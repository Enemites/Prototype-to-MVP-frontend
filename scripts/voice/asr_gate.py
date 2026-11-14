#!/usr/bin/env python3
"""ASR CER gate for bake.py (runs in a python that has faster-whisper, e.g. the eval venv).

JSON lines on stdin:  {"id": "...", "wav": "/path.wav", "ref": "normalised text"}
JSON lines on stdout: {"id": "...", "hyp": "...", "cer": 0.04, "asr_s": 0.8}
CER = character error rate (spaces removed) between normalize_id.speak_key(ref) and
speak_key(whisper hypothesis), so "30 menit" in the hypothesis matches "tiga puluh menit".
"""
import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from normalize_id import speak_key  # noqa: E402


def lev(a: str, b: str) -> int:
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def cer(ref: str, hyp: str) -> float:
    r, h = speak_key(ref).replace(" ", ""), speak_key(hyp).replace(" ", "") if hyp.strip() else ""
    if not r:
        return 0.0
    return round(lev(r, h) / len(r), 4)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="mobiuslabsgmbh/faster-whisper-large-v3-turbo")
    ap.add_argument("--threads", type=int, default=1)
    ap.add_argument("--beam", type=int, default=1)
    a = ap.parse_args()
    if Path(a.model).is_dir():
        os.environ.setdefault("HF_HUB_OFFLINE", "1")
    import numpy as np
    from faster_whisper import WhisperModel

    def decode_audio(path, sampling_rate=16000):
        p = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sampling_rate),
                            "-f", "f32le", "-"], capture_output=True, check=True)
        return np.frombuffer(p.stdout, np.float32).copy()
    m = WhisperModel(a.model, device="cpu", compute_type="int8", cpu_threads=a.threads)
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        if not line.strip():
            continue
        req = json.loads(line)
        t0 = time.time()
        try:
            audio = decode_audio(req["wav"], sampling_rate=16000)
            segs, _ = m.transcribe(audio, language="id", beam_size=a.beam, without_timestamps=True,
                                   condition_on_previous_text=False, vad_filter=False)
            hyp = " ".join(s.text.strip() for s in segs).strip()
            out = {"id": req["id"], "hyp": hyp, "cer": cer(req["ref"], hyp)}
        except Exception as e:  # noqa: BLE001
            out = {"id": req["id"], "hyp": None, "cer": None, "error": str(e)[:200]}
        out["asr_s"] = round(time.time() - t0, 2)
        print(json.dumps(out, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
