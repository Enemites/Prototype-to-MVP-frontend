"""prep_ref.py IN OUT [--nr 10] [--max 10] [--min 6]
highpass 70 Hz -> light afftdn -> squeeze silences (lead/trail removed, internal pauses capped 0.25 s)
-> 2-pass loudnorm -20 LUFS / -2 dBTP -> 24 kHz mono s16; cut to <= max s at the quietest 40 ms frame
between max-2 and max s."""
import sys, subprocess, json, numpy as np, argparse
ap = argparse.ArgumentParser()
ap.add_argument("inp"); ap.add_argument("out")
ap.add_argument("--nr", type=float, default=10)      # afftdn noise reduction dB (0 = off)
ap.add_argument("--max", type=float, default=10.0)
ap.add_argument("--start", type=float, default=0.0)
a = ap.parse_args()
dn = f"afftdn=nr={a.nr}:nf=-45:tn=1," if a.nr > 0 else ""
sil = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03:"
       "stop_periods=-1:stop_duration=0.25:stop_threshold=-42dB:stop_silence=0.25")
pre = f"atrim=start={a.start},highpass=f=70,{dn}{sil}"
def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)
r = run(["ffmpeg", "-nostdin", "-hide_banner", "-i", a.inp, "-af", pre + ",loudnorm=I=-20:TP=-2:LRA=11:print_format=json",
         "-f", "null", "-"])
js = r.stderr[r.stderr.rfind("{"):r.stderr.rfind("}") + 1]
m = json.loads(js)
ln = (f"loudnorm=I=-20:TP=-2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
p = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", a.inp, "-af", pre + "," + ln + ",aresample=24000",
                    "-ac", "1", "-f", "f32le", "-"], capture_output=True)
x = np.frombuffer(p.stdout, np.float32).copy()
sr = 24000
if len(x) > a.max * sr:
    lo, hi = int((a.max - 2) * sr), int(a.max * sr)
    fr = int(0.04 * sr)
    e = [np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(lo, hi - fr, fr // 2)]
    cut = lo + int(np.argmin(e)) * (fr // 2) + fr // 2
    x = x[:cut]
fade = int(0.02 * sr)
x[-fade:] *= np.linspace(1, 0, fade)
pk = np.abs(x).max()
if pk > 0.89:
    x *= 0.89 / pk
import wave
with wave.open(a.out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
print(f"{a.out} {len(x)/sr:.2f}s")
