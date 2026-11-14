#!/usr/bin/env python3
"""Bake static voice lines into small MP3 clips + manifest.json for the browser runtime.

Run with the Chatterbox venv python (see README.md):

    python scripts/voice/bake.py                       # bake everything missing -> public/voice/
    python scripts/voice/bake.py --dry-run --limit 20  # normalise + print only
    python scripts/voice/bake.py --only 2bo2czbf2lo,1clbgx0xeh4 --force
    python scripts/voice/bake.py --prune               # also drop clips whose key left lines.json

Input  scripts/voice/lines.json   [{key, text, voice, by, pri, module, pack, ...}] (processed in file order)
Voices scripts/voice/voices.json  {voices: {id: {ref, t3_ref?, exaggeration, cfg_weight, temperature, ...}}}
Output <out>/<key>.mp3            mono 24 kHz 40 kbps CBR, -18 LUFS integrated, -1 dBTP
       <out>/manifest.json        {"v":1, "voices":{id:{credit,license}}, "clips":{key:{"d","e","v"}}}
Log    scripts/voice/bake-log.jsonl  one JSON row per synthesis attempt

Per line: normalise (normalize_id.py) -> synthesize (fixed seed from key+voice+attempt) -> trim
(lead <= 40 ms, tail <= 120 ms) -> gate (duration vs ~14 chars/s, internal silence, optional ASR CER)
-> re-roll up to --attempts, keep the best -> 2-pass loudnorm -> MP3 -> 15 fps RMS envelope.

Incremental: a key is skipped when <key>.mp3 exists AND manifest.clips[key].v == line.voice.
"""
from __future__ import annotations

import argparse
import collections
import hashlib
import json
import math
import os
import queue
import signal
import subprocess
import sys
import tempfile
import threading
import time
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
from normalize_id import normalize  # noqa: E402

SR = 24000
CPS = 14.0             # expected normalised chars per second
DUR_MIN, DUR_MAX = 0.45, 2.2
MAX_INTERNAL_SIL = 1.2  # s
CER_MAX = 0.25
LEAD_KEEP, TAIL_KEEP = 0.040, 0.120
# Very short lines ("Sepuluh detik.", "Ruang dewan.") are where T3 slips most: the first
# consonant gets lost or the words drift into English. They are rendered with calmer
# settings and, when the ASR gate is on, up to SHORT_ATTEMPTS takes; one read back
# perfectly is accepted at once, otherwise the best take is kept.
SHORT_CHARS = 24          # normalised characters
SHORT_ATTEMPTS = 6
SHORT_CER_MAX = 0.0
SHORT_TUNE = {"exaggeration": min, "cfg_weight": max, "temperature": min}
SHORT_VALUES = {"exaggeration": 0.5, "cfg_weight": 0.5, "temperature": 0.7}
ENV_FPS = 15
LUFS, TP, LRA = -18.0, -1.0, 11.0


# ----------------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------------
SEED_OFFSET = 0


def spec_name(voice: str, norm: str) -> str:
    """The settings a line is rendered with: the voice's own, or its calmer short-line variant."""
    return f"{voice}#short" if len(norm) <= SHORT_CHARS else voice


def seed_for(key: str, voice: str, attempt: int) -> int:
    h = int(hashlib.sha1(f"{key}|{voice}".encode()).hexdigest()[:8], 16)
    return (h + 7919 * (attempt + 3 * SEED_OFFSET)) % (2**31 - 1)


def frame_rms(x: np.ndarray, hop: int) -> np.ndarray:
    n = len(x) // hop
    if n == 0:
        return np.zeros(0)
    return np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)


def trim_and_measure(x: np.ndarray) -> tuple[np.ndarray, dict]:
    """Trim lead/tail silence, measure speech span and the longest internal silence."""
    hop = int(0.010 * SR)
    r = frame_rms(x, hop)
    if len(r) == 0 or r.max() < 1e-4:
        return x, {"speech": False, "max_sil": 0.0, "lead": 0.0, "tail": 0.0}
    ref = np.percentile(r, 95)
    thr = max(ref * 10 ** (-35 / 20), 3e-4)
    on = np.where(r > thr)[0]
    a, b = on[0], on[-1] + 1
    start = max(0, a * hop - int(LEAD_KEEP * SR))
    end = min(len(x), b * hop + int(TAIL_KEEP * SR))
    y = x[start:end].copy()
    fi, fo = int(0.005 * SR), int(0.015 * SR)
    if len(y) > fi + fo:
        y[:fi] *= np.linspace(0, 1, fi)
        y[-fo:] *= np.linspace(1, 0, fo)
    # internal silence: runs below -40 dB re p95 inside the speech span
    thr2 = ref * 10 ** (-40 / 20)
    quiet = r[a:b] < thr2
    longest = run = 0
    for q in quiet:
        run = run + 1 if q else 0
        longest = max(longest, run)
    return y, {"speech": True, "max_sil": round(longest * 0.010, 3), "lead": round(a * 0.010, 3),
               "tail": round((len(r) - b) * 0.010, 3)}


def envelope(x: np.ndarray) -> str:
    hop = SR // ENV_FPS
    n = math.ceil(len(x) / hop)
    if n == 0:
        return ""
    pad = np.zeros(n * hop, np.float32)
    pad[: len(x)] = x
    r = np.sqrt(np.mean(pad.reshape(n, hop) ** 2, axis=1))
    p95 = np.percentile(r, 95)
    if p95 <= 1e-6:
        return "0" * n
    v = np.clip(np.round(r / p95 * 9), 0, 9).astype(int)
    return "".join(str(d) for d in v)


def write_wav(path: Path, x: np.ndarray) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def atomic_write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=path.name, suffix=".tmp", dir=str(path.parent))
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        f.write("\n")
    os.replace(tmp, path)


def loudnorm_pcm(wav_path: Path) -> np.ndarray:
    """Two-pass EBU R128 loudnorm (ffmpeg) -> float32 mono 24 kHz."""
    base = f"loudnorm=I={LUFS}:TP={TP}:LRA={LRA}"
    p = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(wav_path), "-af", base + ":print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True)
    af = base
    try:
        js = p.stderr[p.stderr.rfind("{"): p.stderr.rfind("}") + 1]
        m = json.loads(js)
        if all(math.isfinite(float(m[k])) for k in ("input_i", "input_tp", "input_lra", "input_thresh")):
            af = (f"{base}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
                  f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    except Exception:  # noqa: BLE001 - fall back to one-pass
        pass
    p = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", str(wav_path), "-af", af + f",aresample={SR}",
                        "-ac", "1", "-f", "f32le", "-"], capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr.decode(errors="replace")[-300:])
    return np.frombuffer(p.stdout, np.float32).copy()


def encode_mp3(x: np.ndarray, out: Path) -> None:
    tmp = out.with_name(out.name + ".tmp.mp3")
    p = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-c:a", "libmp3lame", "-b:a", "40k", "-ar", str(SR), "-ac", "1", "-map_metadata", "-1",
                        "-write_xing", "1", str(tmp)], input=x.astype(np.float32).tobytes(), capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr.decode(errors="replace")[-300:])
    os.replace(tmp, out)


# ----------------------------------------------------------------------------
# synthesis worker (one process per --procs, model loaded once)
# ----------------------------------------------------------------------------
def worker_main(wid: int, ckpt: str, threads: int, voices: dict, work: str, tasks, results, t3_weights: str,
                s3_bf16: bool):
    signal.signal(signal.SIGINT, signal.SIG_IGN)
    os.environ.setdefault("OMP_NUM_THREADS", str(threads))
    import torch
    from engine import Engine, VoiceSpec
    eng = Engine(ckpt, threads=threads, t3_weights=t3_weights)
    if s3_bf16:
        eng.tts.s3gen.flow.decoder.estimator.to(torch.bfloat16)
    specs, conds = {}, {}

    def spec_of(name: str):
        if name not in specs:
            vid, _, variant = name.partition("#")
            v = dict(voices[vid])
            if variant == "short":
                for k, pick in SHORT_TUNE.items():
                    v[k] = pick(v[k], SHORT_VALUES[k])
            specs[name] = VoiceSpec(ref=v["ref"], t3_ref=v.get("t3_ref"), exaggeration=v["exaggeration"],
                                    cfg_weight=v["cfg_weight"], temperature=v["temperature"],
                                    cfm_steps=v.get("cfm_steps", 6))
        return specs[name]
    results.put({"type": "ready", "wid": wid, "load_s": round(eng.load_s, 1)})
    parent = os.getppid()
    while True:
        try:
            job = tasks.get(timeout=5)
        except queue.Empty:
            if os.getppid() != parent:  # orphaned (parent killed): exit instead of holding 6 GB
                break
            continue
        if job is None:
            break
        t0 = time.time()
        try:
            name = job.get("spec") or job["voice"]
            if name not in conds:
                conds[name] = eng.conds(spec_of(name))
            x, info = eng.generate(job["norm"], spec_of(name), seed=job["seed"], conds=conds[name])
            y, m = trim_and_measure(x)
            dur = len(y) / SR
            exp = max(len(job["norm"]) / CPS, 0.3)
            ratio = dur / exp
            reasons = []
            if not m["speech"]:
                reasons.append("no_speech")
            if not info.get("eos", True):
                reasons.append("no_eos")
            if ratio < DUR_MIN:
                reasons.append("too_short")
            if ratio > DUR_MAX:
                reasons.append("too_long")
            if m["max_sil"] > MAX_INTERNAL_SIL:
                reasons.append("internal_silence")
            wav = Path(work) / f"{job['key']}.a{job['attempt']}.wav"
            write_wav(wav, y)
            results.put({"type": "attempt", "wid": wid, **job, "wav": str(wav), "dur": round(dur, 3),
                         "expected": round(exp, 2), "ratio": round(ratio, 3), "max_sil": m["max_sil"],
                         "gate": "ok" if not reasons else ",".join(reasons), "t3_s": round(info["t3_s"], 2),
                         "s3_s": round(info.get("s3_s", 0), 2), "wall": round(time.time() - t0, 2),
                         "n_tok": info.get("n_tok")})
        except Exception as e:  # noqa: BLE001
            import traceback
            results.put({"type": "error", "wid": wid, **job, "error": f"{type(e).__name__}: {e}",
                         "trace": traceback.format_exc(limit=4)})


# ----------------------------------------------------------------------------
# ASR gate (separate python, e.g. the eval venv with faster-whisper)
# ----------------------------------------------------------------------------
class AsrGate:
    def __init__(self, python: str, model: str, threads: int):
        cmd = [python, "-I", str(HERE / "asr_gate.py"), "--model", model, "--threads", str(threads)]
        self.p = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                  text=True, bufsize=1, cwd=str(HERE), start_new_session=True)
        self.q: queue.Queue = queue.Queue()
        self.ready = threading.Event()
        threading.Thread(target=self._reader, daemon=True).start()

    def _reader(self):
        for line in self.p.stdout:
            try:
                msg = json.loads(line)
            except json.JSONDecodeError:
                continue
            if msg.get("ready"):
                self.ready.set()
            else:
                self.q.put(msg)
        self.ready.set()
        self.q.put({"dead": True})

    def submit(self, rid: str, wav: str, ref: str):
        self.p.stdin.write(json.dumps({"id": rid, "wav": wav, "ref": ref}, ensure_ascii=False) + "\n")
        self.p.stdin.flush()

    def close(self):
        try:
            self.p.stdin.close()
            self.p.wait(timeout=10)
        except Exception:  # noqa: BLE001
            self.p.kill()


# ----------------------------------------------------------------------------
# main
# ----------------------------------------------------------------------------
def load_voices(path: Path) -> dict:
    cfg = json.loads(path.read_text(encoding="utf-8"))
    voices = cfg.get("voices", cfg)
    out = {}
    for vid, v in voices.items():
        v = dict(v)
        for k in ("ref", "t3_ref"):
            if v.get(k) and v[k] != "builtin":
                p = Path(v[k])
                v[k] = str(p if p.is_absolute() else (path.parent / p).resolve())
                if not Path(v[k]).is_file():
                    raise SystemExit(f"voice {vid}: {k} not found: {v[k]}")
        out[vid] = v
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lines", default=str(HERE / "lines.json"))
    ap.add_argument("--voices", default=str(HERE / "voices.json"))
    ap.add_argument("--out", default=str(ROOT / "public" / "voice"))
    ap.add_argument("--ckpt", default=os.environ.get("CHATTERBOX_ID_CKPT", str(HERE / ".cache" / "chatterbox-id")))
    ap.add_argument("--procs", type=int, default=1, help="parallel synthesis processes (model loaded once each)")
    ap.add_argument("--threads", type=int, default=4, help="torch threads per process")
    ap.add_argument("--limit", type=int, default=0, help="bake at most N lines (after skipping done ones)")
    ap.add_argument("--only", default="", help="comma-separated keys")
    ap.add_argument("--voice", default="", help="only lines of these voice ids (comma-separated)")
    ap.add_argument("--force", action="store_true", help="re-render even if the clip exists")
    ap.add_argument("--prune", action="store_true", help="delete clips/manifest entries whose key left lines.json")
    ap.add_argument("--dry-run", action="store_true", help="normalise and print only")
    ap.add_argument("--attempts", type=int, default=3)
    ap.add_argument("--seed-offset", type=int, default=0,
                    help="shift all seeds (use with --only/--force to get a different take of flagged lines)")
    ap.add_argument("--save-every", type=int, default=10)
    ap.add_argument("--log", default=str(HERE / "bake-log.jsonl"))
    ap.add_argument("--work", default=str(HERE / ".work"), help="scratch dir for attempt WAVs")
    ap.add_argument("--asr-python", default=os.environ.get("VOICE_ASR_PYTHON", ""),
                    help="python with faster-whisper for the CER gate (empty = gate off)")
    ap.add_argument("--asr-model", default=os.environ.get("VOICE_ASR_MODEL", "mobiuslabsgmbh/faster-whisper-large-v3-turbo"))
    ap.add_argument("--asr-threads", type=int, default=1)
    ap.add_argument("--no-asr", action="store_true")
    ap.add_argument("--t3-weights", choices=["fp32", "bf16"], default="fp32")
    ap.add_argument("--s3-fp32", action="store_true", help="keep the S3Gen flow estimator in fp32 (default bf16)")
    a = ap.parse_args()
    global SEED_OFFSET
    SEED_OFFSET = a.seed_offset

    lines = json.loads(Path(a.lines).read_text(encoding="utf-8"))
    voices = load_voices(Path(a.voices))
    out = Path(a.out)
    man_path = out / "manifest.json"
    manifest = {"v": 1, "voices": {}, "clips": {}}
    if man_path.is_file():
        try:
            manifest = json.loads(man_path.read_text(encoding="utf-8"))
            manifest.setdefault("clips", {})
            manifest.setdefault("voices", {})
        except json.JSONDecodeError:
            print("[warn] manifest.json unreadable; starting a new one", file=sys.stderr)

    # de-duplicate keys (first occurrence wins, file order kept)
    seen, todo_all = set(), []
    for ln in lines:
        if ln["key"] in seen:
            continue
        seen.add(ln["key"])
        if ln["voice"] not in voices:
            raise SystemExit(f"line {ln['key']}: unknown voice '{ln['voice']}' (voices.json has {sorted(voices)})")
        todo_all.append(ln)

    if a.prune and not a.dry_run:
        stale = [k for k in manifest["clips"] if k not in seen]
        for k in stale:
            manifest["clips"].pop(k, None)
        n_files = 0
        if out.is_dir():
            for f in out.glob("*.mp3"):
                if f.stem not in seen:
                    f.unlink()
                    n_files += 1
        print(f"[prune] {len(stale)} manifest entries, {n_files} mp3 files removed")

    only = set(filter(None, a.only.split(",")))
    vfilter = set(filter(None, a.voice.split(",")))
    jobs = []
    for ln in todo_all:
        if only and ln["key"] not in only:
            continue
        if vfilter and ln["voice"] not in vfilter:
            continue
        ent = manifest["clips"].get(ln["key"])
        done = (out / f"{ln['key']}.mp3").is_file() and ent is not None and ent.get("v") == ln["voice"]
        if done and not a.force:
            continue
        jobs.append(ln)
    if a.limit:
        jobs = jobs[: a.limit]

    norm = {ln["key"]: normalize(ln["text"]) for ln in jobs}
    if a.dry_run:
        for ln in jobs:
            print(f"{ln['key']}  [{ln['voice']}]  {ln['text']}\n{'':13}-> {norm[ln['key']]}")
        print(f"[dry-run] {len(jobs)} line(s), {sum(len(n) for n in norm.values())} normalised chars, "
              f"~{sum(len(n) for n in norm.values()) / CPS / 60:.1f} min of audio")
        if a.prune:
            stale = [k for k in manifest["clips"] if k not in seen]
            print(f"[dry-run] --prune would remove {len(stale)} manifest entries")
        return 0

    out.mkdir(parents=True, exist_ok=True)
    work = Path(a.work)
    work.mkdir(parents=True, exist_ok=True)

    def save_manifest():
        used = {c["v"] for c in manifest["clips"].values()}
        manifest["voices"] = {vid: {"credit": voices[vid]["credit"], "license": voices[vid]["license"]}
                              for vid in sorted(used) if vid in voices}
        manifest["v"] = 1
        atomic_write_json(man_path, manifest)

    if not jobs:
        if a.prune:
            save_manifest()
        print("nothing to bake")
        return 0

    print(f"[bake] {len(jobs)} line(s) to render, {len(todo_all) - len(jobs)} skipped; procs={a.procs} "
          f"threads={a.threads}; out={out}")

    # ASR gate
    asr = None
    if a.asr_python and not a.no_asr:
        asr = AsrGate(a.asr_python, a.asr_model, a.asr_threads)
    else:
        print("[bake] ASR CER gate off (pass --asr-python to enable)")

    import multiprocessing as mp
    ctx = mp.get_context("spawn")
    tasks, results = ctx.Queue(), ctx.Queue()
    procs = [ctx.Process(target=worker_main, args=(i, a.ckpt, a.threads, voices, str(work), tasks, results,
                                                   a.t3_weights, not a.s3_fp32), daemon=True)
             for i in range(a.procs)]
    for p in procs:
        p.start()

    logf = open(a.log, "a", encoding="utf-8")
    by_key = {ln["key"]: ln for ln in jobs}
    pending = collections.deque({"key": ln["key"], "voice": ln["voice"], "norm": norm[ln["key"]], "attempt": 0,
                                 "spec": spec_name(ln["voice"], norm[ln["key"]]),
                                 "seed": seed_for(ln["key"], ln["voice"], 0)} for ln in jobs)
    attempts: dict[str, list] = collections.defaultdict(list)
    in_flight = 0
    max_in_flight = 2 * a.procs
    finalize_pool = ThreadPoolExecutor(max_workers=2)
    fin_futures = {}
    done = failed = 0
    since_save = 0
    audio_s = 0.0
    t_start = time.time()
    synth_wall = 0.0
    ready = 0
    stop = False

    def log(row):
        row = {"ts": round(time.time(), 1), **row}
        row.pop("wav", None)
        logf.write(json.dumps(row, ensure_ascii=False) + "\n")
        logf.flush()

    def score(r):  # lower is better
        gate_pen = 0 if r["gate"] == "ok" else (2 if r["gate"] == "error" else 1)
        cer = r.get("cer")
        return (gate_pen, cer if cer is not None else 0.0, abs(math.log(max(r["ratio"], 1e-3))))

    def finalize(key, best):
        x = loudnorm_pcm(Path(best["wav"]))
        encode_mp3(x, out / f"{key}.mp3")
        return {"d": round(len(x) / SR, 2), "e": envelope(x), "v": best["voice"]}

    def decide(key):
        """All info for the latest attempt is in; accept, or schedule a re-roll."""
        nonlocal in_flight
        hist = attempts[key]
        last = hist[-1]
        short = str(last.get("spec", "")).endswith("#short") and asr is not None
        cer_max = SHORT_CER_MAX if short else CER_MAX
        ok = last["gate"] == "ok" and (last.get("cer") is None or last["cer"] <= cer_max)
        if not ok and len(hist) < (max(a.attempts, SHORT_ATTEMPTS) if short else a.attempts):
            n = len(hist)
            pending.appendleft({"key": key, "voice": last["voice"], "norm": last["norm"], "attempt": n,
                                "spec": last.get("spec"), "seed": seed_for(key, last["voice"], n)})
            return
        best = min(hist, key=score)
        if best["gate"] == "error":
            nonlocal done, failed
            done += 1
            failed += 1
            print(f"[error] {key}: every attempt failed; no clip written", file=sys.stderr)
            return
        best_ok = best["gate"] == "ok" and (best.get("cer") is None or best["cer"] <= CER_MAX)
        log({"key": key, "voice": best["voice"], "event": "accept", "attempt": best["attempt"], "seed": best["seed"],
             "ok": best_ok, "gate": best["gate"], "cer": best.get("cer"), "attempts": len(hist)})
        fin_futures[finalize_pool.submit(finalize, key, best)] = (key, best_ok)

    def on_interrupt(signum, frame):
        nonlocal stop
        stop = True
        print("\n[bake] interrupt: finishing in-flight work and saving manifest ...", file=sys.stderr)
    signal.signal(signal.SIGINT, on_interrupt)

    try:
        while True:
            # feed workers (re-rolls were pushed to the left of the deque)
            while not stop and pending and in_flight < max_in_flight:
                tasks.put(pending.popleft())
                in_flight += 1
            # collect finished finalizations
            for fut in [f for f in fin_futures if f.done()]:
                key, ok = fin_futures.pop(fut)
                try:
                    manifest["clips"][key] = fut.result()
                    audio_s += manifest["clips"][key]["d"]
                    done += 1
                    failed += 0 if ok else 1
                    since_save += 1
                except Exception as e:  # noqa: BLE001
                    print(f"[error] finalize {key}: {e}", file=sys.stderr)
                    failed += 1
                for p in work.glob(f"{key}.a*.wav"):
                    p.unlink(missing_ok=True)
                if since_save >= a.save_every:
                    save_manifest()
                    since_save = 0
                el = time.time() - t_start
                print(f"[{done}/{len(jobs)}] {key} [{by_key[key]['voice']}] d={manifest['clips'].get(key, {}).get('d')}"
                      f"  audio {audio_s/60:.1f} min, wall {el/60:.1f} min, {done/max(el/60, 1e-6):.1f} lines/min",
                      flush=True)
            # ASR verdicts
            while asr is not None:
                try:
                    msg = asr.q.get_nowait()
                except queue.Empty:
                    break
                if msg.get("dead"):
                    print("[warn] ASR gate process exited; continuing without CER gate", file=sys.stderr)
                    asr = None
                    for key, hist in attempts.items():
                        if hist and hist[-1].get("cer_pending"):
                            hist[-1].pop("cer_pending")
                            decide(key)
                    break
                key, att = msg["id"].rsplit("#", 1)
                r = attempts[key][int(att)]
                r.pop("cer_pending", None)
                r["cer"], r["hyp"] = msg.get("cer"), msg.get("hyp")
                log({"key": key, "voice": r["voice"], "event": "asr", "attempt": r["attempt"], "cer": r["cer"],
                     "hyp": r["hyp"], "asr_s": msg.get("asr_s"), **({"error": msg["error"]} if msg.get("error") else {})})
                decide(key)
            # synthesis results
            try:
                r = results.get(timeout=0.2)
            except queue.Empty:
                r = None
            if r is not None:
                if r["type"] == "ready":
                    ready += 1
                    print(f"[worker {r['wid']}] model loaded in {r['load_s']}s", flush=True)
                elif r["type"] == "error":
                    in_flight -= 1
                    print(f"[error] {r['key']}: {r['error']}\n{r.get('trace', '')}", file=sys.stderr)
                    log({k: r[k] for k in ("key", "voice", "attempt", "seed", "error")} | {"event": "error"})
                    attempts[r["key"]].append({**r, "gate": "error", "ratio": 1.0, "dur": 0})
                    decide(r["key"])
                else:
                    in_flight -= 1
                    synth_wall += r["wall"]
                    attempts[r["key"]].append(r)
                    log({"key": r["key"], "voice": r["voice"], "spec": r.get("spec"), "event": "synth", "attempt": r["attempt"],
                         "seed": r["seed"], "text": by_key[r["key"]]["text"], "norm": r["norm"], "dur": r["dur"],
                         "expected": r["expected"], "ratio": r["ratio"], "max_sil": r["max_sil"], "gate": r["gate"],
                         "t3_s": r["t3_s"], "s3_s": r["s3_s"], "wall": r["wall"], "n_tok": r["n_tok"],
                         "rtf": round(r["wall"] / max(r["dur"], 1e-3), 2)})
                    if r["gate"] == "ok" and asr is not None:
                        r["cer_pending"] = True
                        asr.submit(f"{r['key']}#{len(attempts[r['key']]) - 1}", r["wav"], r["norm"])
                    else:
                        decide(r["key"])
            busy = (pending and not stop) or in_flight > 0 or fin_futures or \
                any(h and h[-1].get("cer_pending") for h in attempts.values())
            if not busy:
                break
    finally:
        for _ in procs:
            tasks.put(None)
        finalize_pool.shutdown(wait=True)
        for fut, (key, ok) in list(fin_futures.items()):
            try:
                manifest["clips"][key] = fut.result()
                done += 1
            except Exception:  # noqa: BLE001
                pass
        save_manifest()
        logf.close()
        if asr is not None:
            asr.close()
        for p in procs:
            p.join(timeout=10)
            if p.is_alive():
                p.terminate()

    el = time.time() - t_start
    n_att = sum(len(h) for h in attempts.values())
    print(f"[bake] done {done} line(s) ({failed} kept despite failing the gate), {n_att} attempts, "
          f"{audio_s/60:.2f} min audio in {el/60:.2f} min wall -> RTF {el/max(audio_s, 1e-6):.2f}, "
          f"{done/max(el/60, 1e-6):.1f} lines/min. manifest: {man_path}")
    return 0 if not stop else 130


if __name__ == "__main__":
    sys.exit(main())
