// EXPERIMENT · /experiments/feature1 — "membaca isi pilihan".
// The same four real decisions, shown in six ways (V0 = the arena today). The
// situation is read first, on its own; the clock starts when the options
// appear and stops at the commit. Every try is kept in this browser
// (localStorage) so the variants can be compared side by side.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Shuffle, Copy, Trash2, Check, X } from 'lucide-react';
import '../../experience/xp.css';
import { SCENARIOS } from '../../experience/sim/scenarios';
import { Dock } from '../../experience/decisions/Dock';
import { HoldToCommit } from '../../experience/decisions/HoldToCommit';
import { VitalsStrip } from '../../experience/stage/Instruments';
import { PeopleStrip } from '../../experience/stage/Rails';
import { CASES, VARIANTS, VERBS } from '../../experiments/feature1/annotations';
import { CompactCards, SceneChoice, targetName } from '../../experiments/feature1/Variants';
import { isObject } from '../../experiments/feature1/Props';

const STORE = 'exp-feature1-v1';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '[]');
  } catch {
    return [];
  }
};
const save = (rows) => {
  try {
    localStorage.setItem(STORE, JSON.stringify(rows));
  } catch {
    /* private mode: results live for this visit only */
  }
};
const words = (s) => (s ?? '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

function idVoice() {
  if (typeof speechSynthesis === 'undefined') return null;
  const vs = speechSynthesis.getVoices().filter((v) => /^id/i.test(v.lang));
  return vs.find((v) => /natural|online|google/i.test(v.name)) ?? vs[0] ?? null;
}
function speak(text) {
  if (typeof speechSynthesis === 'undefined' || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'id-ID';
  const v = idVoice();
  if (v) u.voice = v;
  u.rate = 1.05;
  speechSynthesis.speak(u);
}

/** One test case: the realm's decision, its options merged with the experiment's annotations. */
function useCase(caseKey, three) {
  return useMemo(() => {
    const c = CASES.find((x) => x.key === caseKey) ?? CASES[0];
    const scenario = SCENARIOS.find((s) => s.id === c.realm);
    const beat = scenario.beats[c.beat];
    const decision = beat.decision;
    const people = scenario.stakeholders ?? [];
    const all = decision.module.payload.options.map((o) => {
      const a = c.options[o.id] ?? {};
      const targetWho = isObject(a.target) ? null : typeof a.target === 'string' ? people.find((p) => p.id === a.target) ?? { id: a.target, name: a.target } : a.target;
      return { ...o, ...a, targetWho };
    });
    const options = three ? all.filter((o) => !o.drop) : all;
    const module = { ...decision.module, payload: { ...decision.module.payload, options: decision.module.payload.options.filter((o) => options.some((x) => x.id === o.id)) } };
    const world = { vitals: Object.fromEntries(scenario.vitals.map((v) => [v.id, v.value])), stakeholders: people };
    return { c, scenario, beat, decision, module, options, people, world };
  }, [caseKey, three]);
}

export default function Feature1() {
  const [variant, setVariant] = useState('v0');
  const [caseKey, setCaseKey] = useState('port');
  const [three, setThree] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [phase, setPhase] = useState('brief'); // brief → choose → rate → done
  const [lifted, setLifted] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [rows, setRows] = useState(load);
  const [trial, setTrial] = useState(null); // { words, ms, inspected, chosen }
  const [ease, setEase] = useState(0);
  const [intended, setIntended] = useState(null);
  const t0 = useRef(0);
  const looked = useRef(new Set());
  const lifts = useRef(0);
  const box = useRef(null);
  const K = useCase(caseKey, three);
  const V = VARIANTS.find((v) => v.id === variant);

  const reset = useCallback(() => {
    setPhase('brief');
    setLifted(null);
    setForecast(null);
    setTrial(null);
    setEase(0);
    setIntended(null);
    looked.current = new Set();
    lifts.current = 0;
  }, []);
  useEffect(reset, [variant, caseKey, three, reset]);

  // what is on screen when the options appear, before anything is lifted
  const [shownWords, setShownWords] = useState(0);
  useLayoutEffect(() => {
    if (phase !== 'choose') return undefined;
    t0.current = performance.now();
    const id = setTimeout(() => setShownWords(words(box.current?.innerText)), 350);
    return () => clearTimeout(id);
  }, [phase, variant, caseKey, three]);

  const lift = useCallback(
    (id) => {
      setLifted(id);
      if (!id) return setForecast(null);
      looked.current.add(id);
      lifts.current += 1;
      const out = { selected_option_ids: [id] };
      setForecast(K.decision.forecast?.(out, K.world) ?? null);
      if (voiceOn) {
        const o = K.options.find((x) => x.id === id);
        const lvl = Number(variant.slice(1));
        speak(lvl >= 3 ? `${VERBS[o.verb].label} ${targetName(o)}. ${o.label}. Harganya: ${o.cost}.` : lvl === 2 ? `${VERBS[o.verb].label}. ${o.label}.` : o.label);
      }
    },
    [K, voiceOn, variant]
  );

  const finish = useCallback(
    (chosen) => {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
      setTrial({ words: shownWords, ms: Math.round(performance.now() - t0.current), inspected: looked.current.size, lifts: lifts.current, chosen });
      setPhase('rate');
    },
    [shownWords]
  );

  // V0: the real Dock reports previews and the commit itself
  const onPreview = useCallback(
    (_id, output) => {
      const sel = output?.selected_option_ids?.[0];
      if (sel && !looked.current.has(sel)) looked.current.add(sel);
      if (sel) lifts.current += 1;
      setForecast(output ? K.decision.forecast?.(output, K.world) ?? null : null);
      if (voiceOn && sel) speak(K.options.find((x) => x.id === sel)?.label);
    },
    [K, voiceOn]
  );
  const onDockCommit = useCallback((list) => finish(list?.[0]?.output?.selected_option_ids?.[0] ?? null), [finish]);

  const record = () => {
    const chosen = K.options.find((o) => o.id === trial.chosen);
    const row = { at: Date.now(), variant, case: caseKey, three, voice: voiceOn, words: trial.words, sec: +(trial.ms / 1000).toFixed(1), inspected: trial.inspected, lifts: trial.lifts, chosen: chosen?.label ?? trial.chosen, ease, intended };
    const next = [...rows, row];
    setRows(next);
    save(next);
    setPhase('done');
  };

  // next untried pair: the variant with the fewest tries, on a case it has not met
  const suggest = () => {
    const count = (v) => rows.filter((r) => r.variant === v).length;
    const v = [...VARIANTS].sort((a, b) => count(a.id) - count(b.id))[0].id;
    const used = new Set(rows.filter((r) => r.variant === v).map((r) => r.case));
    const seen = new Set(rows.map((r) => r.case));
    const c = CASES.find((x) => !used.has(x.key) && !seen.has(x.key)) ?? CASES.find((x) => !used.has(x.key)) ?? CASES[Math.floor(Math.random() * CASES.length)];
    setVariant(v);
    setCaseKey(c.key);
  };

  const summary = useMemo(
    () =>
      VARIANTS.map((v) => {
        const r = rows.filter((x) => x.variant === v.id);
        const avg = (k) => (r.length ? r.reduce((a, x) => a + (Number(x[k]) || 0), 0) / r.length : null);
        const rated = r.filter((x) => x.ease);
        return {
          v,
          n: r.length,
          words: avg('words'),
          sec: avg('sec'),
          inspected: avg('inspected'),
          ease: rated.length ? rated.reduce((a, x) => a + x.ease, 0) / rated.length : null,
          right: r.filter((x) => x.intended != null).length ? (100 * r.filter((x) => x.intended === true).length) / r.filter((x) => x.intended != null).length : null,
        };
      }),
    [rows]
  );

  const chosenOpt = trial && K.options.find((o) => o.id === trial.chosen);
  const level = Number(variant.slice(1));

  return (
    <div className="xp-root" style={{ overflowY: 'auto', height: '100dvh' }}>
      <div className="mx-auto max-w-[1080px] px-4 pb-16">
        <header className="flex items-center gap-3 h-[60px]">
          <Link to="/lab" className="xp-btn xp-btn-ghost xp-icon-btn" aria-label="Kembali ke Lab">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="xp-kicker">Eksperimen · fitur 1</div>
            <div className="text-[15px] font-semibold truncate">Membaca isi pilihan: mana yang paling cepat dipahami?</div>
          </div>
        </header>

        {/* the variants */}
        <nav className="xp-noscroll flex gap-2 overflow-x-auto pb-1" aria-label="Varian">
          {VARIANTS.map((v) => (
            <button key={v.id} type="button" onClick={() => setVariant(v.id)} className="shrink-0 rounded-[12px] border px-3 py-2 text-left" style={{ borderColor: variant === v.id ? 'var(--xp-ink)' : 'var(--xp-line-2)', background: variant === v.id ? 'var(--xp-ink)' : 'transparent', color: variant === v.id ? 'var(--xp-bg)' : 'var(--xp-ink)' }}>
              <div className="xp-mono text-[10px] tracking-[0.12em] opacity-70">{v.short}</div>
              <div className="text-[13px] font-semibold whitespace-nowrap">{v.name}</div>
            </button>
          ))}
        </nav>
        <p className="mt-2 text-[13.5px]" style={{ color: 'var(--xp-ink-2)' }}>
          <b>{V.short}</b> · {V.idea}
        </p>

        {/* the case and the conditions */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {CASES.map((c) => (
            <button key={c.key} type="button" onClick={() => setCaseKey(c.key)} className="xp-chip normal-case tracking-normal text-[12px]" style={{ background: caseKey === c.key ? 'var(--xp-bg-4)' : 'transparent', color: caseKey === c.key ? 'var(--xp-ink)' : 'var(--xp-ink-3)', borderColor: caseKey === c.key ? 'var(--xp-line-3)' : undefined }}>
              {c.name}
            </button>
          ))}
          <span className="mx-1 h-4 w-px" style={{ background: 'var(--xp-line-2)' }} />
          <label className="inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer">
            <input type="checkbox" checked={three} onChange={(e) => setThree(e.target.checked)} /> 3 pilihan saja
          </label>
          <label className="inline-flex items-center gap-1.5 text-[12.5px] cursor-pointer">
            <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} /> Ucapkan aksi saat diangkat
          </label>
          <button type="button" onClick={suggest} className="xp-btn xp-btn-ghost h-8 px-3 text-[12px] ml-auto">
            <Shuffle className="h-3.5 w-3.5" /> Pasangan berikutnya
          </button>
        </div>

        {/* the test */}
        <section className="mt-4 rounded-[16px] border p-4 sm:p-5" style={{ borderColor: 'var(--xp-line-2)', background: 'var(--xp-bg-2)' }}>
          {phase === 'brief' && (
            <div className="max-w-[640px]">
              <div className="xp-kicker">1 · Baca situasinya (tidak dihitung)</div>
              <h2 className="xp-serif mt-2 text-[28px] leading-tight">{K.beat.headline}</h2>
              <p className="xp-serif mt-3 text-[16.5px] leading-[1.5]" style={{ color: 'var(--xp-ink-2)' }}>
                {K.beat.dispatch}
              </p>
              <p className="mt-3 text-[15px] font-semibold">{K.beat.title}</p>
              <button type="button" className="xp-btn xp-btn-solid h-11 px-5 mt-5" onClick={() => setPhase('choose')}>
                Lihat pilihan <ArrowRight className="h-4 w-4" />
              </button>
              <p className="xp-mono text-[10.5px] mt-3" style={{ color: 'var(--xp-ink-3)' }}>
                Waktu mulai dihitung saat pilihan muncul, berhenti saat kamu menahan tombol. Tanpa hitung mundur.
              </p>
            </div>
          )}

          {phase === 'choose' && (
            <div>
              <div className="xp-kicker mb-2">2 · Pilih (dihitung) · {K.beat.title}</div>
              <div className="-mx-4 sm:-mx-5">
                <VitalsStrip vitals={K.scenario.vitals} forecast={forecast} compact />
              </div>
              <div className="mt-3">
                <PeopleStrip people={K.people} forecast={forecast} />
              </div>
              <div ref={box} className="mt-4">
                {variant === 'v0' && <Dock modules={[K.module]} vitals={K.scenario.vitals} people={K.people} onPreview={onPreview} onCommit={onDockCommit} />}
                {level >= 1 && level <= 4 && (
                  <>
                    <CompactCards options={K.options} level={level} lifted={lifted} onLift={lift} tension={K.scenario.tension} />
                    <div className="mt-5 flex justify-center">
                      <HoldToCommit key={`${variant}-${caseKey}`} ready={!!lifted} label={lifted ? 'Tahan untuk memutuskan' : 'Angkat satu kartu dulu'} onCommit={() => finish(lifted)} />
                    </div>
                  </>
                )}
                {variant === 'v5' && (
                  <>
                    <SceneChoice options={K.options} setting={K.c.setting} role={K.scenario.role} lifted={lifted} onLift={lift} people={K.people} />
                    <div className="mt-4 flex justify-center">
                      <HoldToCommit key={`${variant}-${caseKey}`} ready={!!lifted} label={lifted ? 'Tahan untuk memutuskan' : 'Ketuk satu sasaran dulu'} onCommit={() => finish(lifted)} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {phase === 'rate' && trial && (
            <div className="max-w-[640px]">
              <div className="xp-kicker">3 · Dua pertanyaan singkat</div>
              <p className="mt-2 text-[15px]">
                Kamu memilih: <b>{chosenOpt?.label ?? trial.chosen}</b>
              </p>
              <p className="mt-4 text-[14px] font-semibold">Apakah itu tindakan yang kamu maksud?</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setIntended(true)} className="xp-btn h-10 px-4" style={{ background: intended === true ? 'var(--xp-stable)' : undefined, color: intended === true ? '#0d0d0c' : undefined }}>
                  <Check className="h-4 w-4" /> Ya
                </button>
                <button type="button" onClick={() => setIntended(false)} className="xp-btn h-10 px-4" style={{ background: intended === false ? 'var(--xp-signal)' : undefined, color: intended === false ? '#0d0d0c' : undefined }}>
                  <X className="h-4 w-4" /> Bukan, keliru
                </button>
              </div>
              <p className="mt-4 text-[14px] font-semibold">Seberapa mudah memahami isi pilihan-pilihannya?</p>
              <div className="mt-2 flex gap-1.5 items-center">
                <span className="text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>sulit</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setEase(n)} className="h-10 w-10 rounded-full border text-[14px] font-semibold" style={{ borderColor: 'var(--xp-line-3)', background: ease === n ? 'var(--xp-ink)' : 'transparent', color: ease === n ? 'var(--xp-bg)' : 'var(--xp-ink)' }}>
                    {n}
                  </button>
                ))}
                <span className="text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>mudah</span>
              </div>
              <button type="button" disabled={!ease || intended == null} className="xp-btn xp-btn-solid h-11 px-5 mt-5" onClick={record}>
                Simpan hasil <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {phase === 'done' && trial && (
            <div className="max-w-[640px]">
              <div className="xp-kicker">Tersimpan</div>
              <div className="mt-2 grid grid-cols-3 gap-2 max-w-[440px]">
                <Stat k="kata terlihat" v={trial.words} />
                <Stat k="detik memilih" v={(trial.ms / 1000).toFixed(1)} />
                <Stat k="kartu dilihat" v={trial.inspected} />
              </div>
              <p className="xp-serif italic mt-4 text-[15px]" style={{ color: 'var(--xp-ink-2)' }}>
                {chosenOpt?.hint}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" className="xp-btn xp-btn-solid h-11 px-5" onClick={suggest}>
                  Pasangan berikutnya <Shuffle className="h-4 w-4" />
                </button>
                <button type="button" className="xp-btn h-11 px-5" onClick={reset}>
                  Ulangi yang ini
                </button>
              </div>
            </div>
          )}
        </section>

        {/* results */}
        <section className="mt-8">
          <div className="flex items-center gap-2">
            <h2 className="xp-kicker">Hasil di browser ini ({rows.length} percobaan)</h2>
            <button type="button" className="xp-btn xp-btn-ghost h-8 px-2.5 text-[11.5px] ml-auto" onClick={() => navigator.clipboard?.writeText(JSON.stringify(rows, null, 1))} disabled={!rows.length}>
              <Copy className="h-3.5 w-3.5" /> Salin JSON
            </button>
            <button
              type="button"
              className="xp-btn xp-btn-ghost h-8 px-2.5 text-[11.5px]"
              onClick={() => {
                if (!rows.length || !window.confirm('Hapus semua hasil di browser ini?')) return;
                setRows([]);
                save([]);
              }}
              disabled={!rows.length}
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </button>
          </div>
          <div className="mt-3 overflow-x-auto xp-noscroll">
            <table className="w-full text-[13px] min-w-[620px]">
              <thead>
                <tr className="text-left xp-mono text-[10.5px] tracking-[0.06em]" style={{ color: 'var(--xp-ink-3)' }}>
                  <th className="py-1.5 pr-3 font-normal">Varian</th>
                  <th className="py-1.5 pr-3 font-normal">Percobaan</th>
                  <th className="py-1.5 pr-3 font-normal">Kata terlihat</th>
                  <th className="py-1.5 pr-3 font-normal">Detik memilih</th>
                  <th className="py-1.5 pr-3 font-normal">Kartu dilihat</th>
                  <th className="py-1.5 pr-3 font-normal">Mudah (1–5)</th>
                  <th className="py-1.5 pr-3 font-normal">Sesuai maksud</th>
                </tr>
              </thead>
              <tbody>
                {summary.map(({ v, n, words: w, sec, inspected, ease: e, right }) => (
                  <tr key={v.id} className="border-t" style={{ borderColor: 'var(--xp-line)' }}>
                    <td className="py-2 pr-3">
                      <b>{v.short}</b> {v.name}
                    </td>
                    <td className="py-2 pr-3">{n || '–'}</td>
                    <td className="py-2 pr-3">{w == null ? '–' : Math.round(w)}</td>
                    <td className="py-2 pr-3">{sec == null ? '–' : sec.toFixed(1)}</td>
                    <td className="py-2 pr-3">{inspected == null ? '–' : inspected.toFixed(1)}</td>
                    <td className="py-2 pr-3">{e == null ? '–' : e.toFixed(1)}</td>
                    <td className="py-2 pr-3">{right == null ? '–' : `${Math.round(right)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12.5px] leading-relaxed" style={{ color: 'var(--xp-ink-3)' }}>
            Agar adil: uji tiap varian di realm yang belum pernah kamu lihat (tombol <i>Pasangan berikutnya</i> memilihkannya), karena membaca kartu yang sama dua kali selalu lebih cepat. "Kata terlihat" dihitung dari teks di layar saat pilihan muncul, sebelum ada kartu yang diangkat.
          </p>
        </section>

        <section className="mt-8 pt-5 border-t" style={{ borderColor: 'var(--xp-line)' }}>
          <h2 className="xp-kicker">Kosakata kata kerja (V2–V5)</h2>
          <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(VERBS).map(([k, v]) => {
              const I = v.icon;
              return (
                <li key={k} className="flex items-center gap-2 text-[13px]">
                  <span className="grid place-items-center rounded-full shrink-0" style={{ width: 26, height: 26, background: v.color, color: '#15130f' }}>
                    <I className="h-[14px] w-[14px]" strokeWidth={2.4} />
                  </span>
                  <span>
                    <b>{v.label}</b> <span style={{ color: 'var(--xp-ink-3)' }}>· {v.gloss}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ k, v }) {
  return (
    <div className="rounded-[10px] border px-3 py-2" style={{ borderColor: 'var(--xp-line-2)' }}>
      <div className="xp-display text-[22px] leading-none">{v}</div>
      <div className="xp-mono text-[10px] mt-1" style={{ color: 'var(--xp-ink-3)' }}>
        {k}
      </div>
    </div>
  );
}
