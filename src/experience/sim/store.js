// PLATFORM (demo) · what stays on this device between visits: a run you left,
// how each realm ended, and two reading preferences. Nothing is sent anywhere.

const RUN = 'xp-run:';
const DONE = 'xp-done';
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable: the run simply is not kept */
  }
};

export const saveRun = (id, run) => write(RUN + id, run);
export const clearRun = (id) => write(RUN + id, null);
export function loadRun(id, beats) {
  const run = read(RUN + id, null);
  // a saved run from an older version of the content is dropped, not half-loaded
  if (!run || run.over || !beats[run.beatId] || run.log?.some((e) => !beats[e.beatId])) return null;
  return run;
}

/** { [realm]: { plays, met, of, best, hit, guessed, guessHistory, at } } */
export const doneOf = (id) => read(DONE, {})[id] ?? null;
export function recordDone(id, { met, of, hit, guessed }) {
  const all = read(DONE, {});
  const was = all[id];
  all[id] = { plays: (was?.plays ?? 0) + 1, met, of, best: Math.max(was?.best ?? 0, met), hit, guessed, before: was ? { met: was.met, hit: was.hit, guessed: was.guessed } : null, at: Date.now() };
  write(DONE, all);
  return all[id];
}

export const prefs = {
  get noTimer() {
    return read('xp-no-timer', false);
  },
  set noTimer(v) {
    write('xp-no-timer', v ? true : null);
  },
};
