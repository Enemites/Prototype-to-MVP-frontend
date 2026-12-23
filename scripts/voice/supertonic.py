#!/usr/bin/env python3
"""Voice track -> raw takes, generated locally with Supertonic 3 (Indonesian, ten voices).

Nothing is sent anywhere: the model runs on this machine, on the CPU.

  pip install sherpa-onnx soundfile
  # model files (once): sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 from
  # https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models
  python3 scripts/voice/supertonic.py --model <unpacked dir> --out <raw dir> [--only id,id]
  node scripts/voice/build.mjs --raw <raw dir>

Each line uses `voices[line.voice].sid`; a line with `"tone": "tense"` is said a little faster.
"""
import argparse, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True, help='the unpacked Supertonic 3 directory')
    ap.add_argument('--out', required=True, help='raw takes dir (<line id>.wav)')
    ap.add_argument('--only', default='', help='comma-separated line ids')
    a = ap.parse_args()

    import sherpa_onnx
    import soundfile as sf

    f = lambda name: os.path.join(a.model, name)
    tts = sherpa_onnx.OfflineTts(
        sherpa_onnx.OfflineTtsConfig(
            model=sherpa_onnx.OfflineTtsModelConfig(
                supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(
                    duration_predictor=f('duration_predictor.int8.onnx'),
                    text_encoder=f('text_encoder.int8.onnx'),
                    vector_estimator=f('vector_estimator.int8.onnx'),
                    vocoder=f('vocoder.int8.onnx'),
                    tts_json=f('tts.json'),
                    unicode_indexer=f('unicode_indexer.bin'),
                    voice_style=f('voice.bin'),
                ),
                num_threads=4,
            )
        )
    )
    track = json.load(open(os.path.join(ROOT, 'scripts', 'voice', 'track.json'), encoding='utf-8'))
    only = {x for x in a.only.split(',') if x}
    os.makedirs(a.out, exist_ok=True)
    n = 0
    for line in track['lines']:
        if only and line['id'] not in only:
            continue
        cfg = sherpa_onnx.GenerationConfig()
        cfg.num_steps = 12
        cfg.sid = track['voices'][line['voice']]['sid']
        cfg.speed = 1.12 if line.get('tone') == 'tense' else 1.0
        cfg.extra = {'lang': track['language']}
        audio = tts.generate(line['say'], cfg)
        sf.write(os.path.join(a.out, f"{line['id']}.wav"), audio.samples, audio.sample_rate, subtype='PCM_16')
        n += 1
        print(f"{line['id']:<20} {len(audio.samples) / audio.sample_rate:5.1f}s  {line['say']}", flush=True)
    print(f'{n} takes -> {a.out}', file=sys.stderr)


if __name__ == '__main__':
    main()
