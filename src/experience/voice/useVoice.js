// PLATFORM · React bindings of the voice layer.
import { useEffect, useSyncExternalStore } from 'react';
import { voice } from './engine';
import { reader } from './reader';

/** { level, rate, current, history } — re-renders when a line starts or ends. */
export function useVoiceState() {
  return useSyncExternalStore(voice.subscribe, voice.snapshot, voice.snapshot);
}

/**
 * Mouth of one speaker: -1 when silent, else 0 (closed) · 1 · 2 (open).
 * Only components that ask for a speaker re-render at the flap rate.
 */
export function useMouth(who) {
  const get = () => voice.mouthOf(who);
  return useSyncExternalStore(voice.subscribeMouth, get, get);
}

/** true while `who` is speaking — re-renders only when the line starts and ends. */
export function useSpeaking(who) {
  const get = () => voice.mouthOf(who) >= 0;
  return useSyncExternalStore(voice.subscribeMouth, get, get);
}

/**
 * Say `text` once when it first appears (or changes) — for scene titles and
 * other lines tied to something being shown. `when` gates it (default true).
 */
export function useSayOnShow(text, opts, when = true) {
  useEffect(() => {
    if (!when || !text) return;
    voice.say(text, opts);
    // opts are read at the moment the text appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, when]);
}

/** { on, available, ready, speaking } of the read-aloud. */
export function useReaderState() {
  return useSyncExternalStore(reader.subscribe, reader.snapshot, reader.snapshot);
}

/**
 * The text this screen needs read aloud (read-aloud on): read once it shows
 * (or changes), stopped when it leaves. Hosts pass the situation, question,
 * consequence or brief in reading order; what the voice-over says is skipped.
 */
export function useReadAloud(texts, active = true) {
  const list = (texts ?? []).filter((t) => typeof t === 'string' && t.trim());
  const key = list.join('\n');
  useEffect(() => {
    if (!active || !key) return undefined;
    const id = {};
    reader.show(id, key.split('\n'));
    return () => reader.hide(id);
  }, [key, active]);
}
