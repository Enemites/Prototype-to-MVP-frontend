#!/usr/bin/env python3
"""Voice track -> raw takes, generated locally with Kokoro-82M (open weights, Apache-2.0).

Nothing is sent anywhere: the model runs on this machine. Kokoro speaks English
(American `a*` and British `b*` voices), so it reads the earlier English track, track.en.json.
The Indonesian track (track.json) is spoken by supertonic.py.

  pip install kokoro-onnx soundfile
  # model files (once): kokoro-v1.0.onnx and voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  python3 scripts/voice/kokoro.py --models <dir> --out <raw dir> [--only id,id]
  node scripts/voice/build.mjs --raw <raw dir>

Each line's voice is `voices[line.voice].kokoro`; `voices[...].speed` (default 1)
sets its pace, and a line with `"tone": "tense"` is said a little faster.
"""
import argparse, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', required=True, help='dir with kokoro-v1.0.onnx and voices-v1.0.bin')
    ap.add_argument('--out', required=True, help='raw takes dir (<line id>.wav)')
    ap.add_argument('--only', default='', help='comma-separated line ids')
    a = ap.parse_args()

    import soundfile as sf
    from kokoro_onnx import Kokoro

    track = json.load(open(os.path.join(ROOT, 'scripts', 'voice', 'track.en.json'), encoding='utf-8'))
    only = {x for x in a.only.split(',') if x}
    k = Kokoro(os.path.join(a.models, 'kokoro-v1.0.onnx'), os.path.join(a.models, 'voices-v1.0.bin'))
    os.makedirs(a.out, exist_ok=True)
    n = 0
    for line in track['lines']:
        if only and line['id'] not in only:
            continue
        v = track['voices'][line['voice']]
        name = v['kokoro']
        lang = 'en-gb' if name.startswith('b') else 'en-us'
        speed = float(v.get('speed', 1.0)) * (1.08 if line.get('tone') == 'tense' else 1.0)
        text = re.sub(r'\[[^\]]*\]\s*', '', line['say']).strip()
        audio, sr = k.create(text, voice=name, speed=speed, lang=lang)
        sf.write(os.path.join(a.out, f"{line['id']}.wav"), audio, sr, subtype='PCM_16')
        n += 1
        print(f"{line['id']:<24} {name:<11} {len(audio) / sr:5.1f}s  {text}", flush=True)
    print(f'{n} takes -> {a.out}', file=sys.stderr)


if __name__ == '__main__':
    main()
