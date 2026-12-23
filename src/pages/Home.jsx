import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SCENARIOS, scenarioById } from '@/experience/sim/scenarios';
import { doneOf, loadRun } from '@/experience/sim/store';
import { useSimWorld } from '@/experience/sim/useSimWorld';
import { Dock } from '@/experience/decisions/Dock';
import { Outcome } from '@/experience/stage/Outcome';
import { VitalsStrip } from '@/experience/stage/Instruments';
import { payloadOf } from '@/experience/model';
import { SitePage } from '@/experience/SiteHeader';

const FIRST = 'runway';

/**
 * Home is the first decision itself. Nothing is described that can be done:
 * choose, guess the price, see the consequence. The run is saved, so carrying
 * on in the realm starts at decision two.
 */
export default function Home() {
  const navigate = useNavigate();
  const s = scenarioById(FIRST);
  const [left] = useState(() => SCENARIOS.map((x) => ({ s: x, run: loadRun(x.id, x.beats) })).find((x) => x.run) ?? null);
  const [played] = useState(() => SCENARIOS.some((x) => doneOf(x.id)));
  const back = left || played;
  return (
    <SitePage>
      <div className="xs-hero">
        <div>
          <h1 className="xs-h1">Latihan mengambil keputusan, lengkap dengan akibatnya.</h1>
          <p className="xs-lead">Kamu pegang satu peran, memutuskan, lalu menebak apa yang akan memburuk. Tebakan yang meleset menunjukkan bagian yang belum kamu lihat.</p>
          {left && (
            <Link to={`/realms?play=${left.s.id}`} className="xp-btn xp-btn-solid mt-5" style={{ minHeight: 52, fontSize: 16 }}>
              Lanjutkan {left.s.title}, keputusan ke-{left.run.step}
            </Link>
          )}
          {!left && played && (
            <Link to="/realms" className="xp-btn xp-btn-solid mt-5" style={{ minHeight: 52, fontSize: 16 }}>
              Pilih realm berikutnya
            </Link>
          )}
          {!back && (
            <p className="xs-lead">
              Coba satu keputusan di sini, tanpa akun. Atau <Link to="/realms" className="xs-link">lihat semua realm</Link>.
            </p>
          )}
        </div>
        {!back && <FirstDecision s={s} onMore={() => navigate(`/realms?play=${FIRST}`)} />}
      </div>
      <section className="xs-sec">
        <h2 className="xs-h2">Yang terjadi di dalam realm</h2>
        <ol className="xs-steps">
          <li>
            <b>Kamu membaca situasinya</b>Satu kejadian, satu grafik, dan empat angka yang jadi sasaranmu.
          </li>
          <li>
            <b>Kamu memutuskan dan menebak harganya</b>Kartu menunjukkan apa yang kamu dapat. Apa yang kamu korbankan, kamu tebak sendiri.
          </li>
          <li>
            <b>Kamu melihat akibat dan sebabnya</b>Setiap angka yang berubah punya alasan. Di akhir, kamu bisa mengulang dari keputusan yang paling menentukan.
          </li>
        </ol>
      </section>
    </SitePage>
  );
}

function FirstDecision({ s, onMore }) {
  const world = useSimWorld(FIRST);
  const [draft, setDraft] = useState(null);
  const { phase, actions, screen, beat } = world;
  // situation and choice share this page, so the decision is open from the start
  const { begin } = actions;
  useEffect(() => begin(), [begin]);
  // the consequence is read from its first line, wherever the choice was made
  const table = useRef(null);
  useEffect(() => {
    if (phase === 'outcome') table.current?.scrollIntoView({ block: 'start' });
  }, [phase]);
  const id = draft?.selected_option_ids?.[0];
  const opt = id && screen.modules[0] && payloadOf(screen.modules[0]).options.find((o) => o.id === id);
  const promise = opt ? Object.fromEntries(opt.buys.map((b) => [b.vital, b.level])) : null;
  if (phase === 'outcome')
    return (
      <div ref={table} className="xs-table">
        <VitalsStrip vitals={world.vitals} showDelta explain />
        <Outcome outcome={world.outcome} world={world} onContinue={onMore} />
      </div>
    );
  return (
    <div className="xs-table">
      <header>
        <p className="xs-table-tag">
          {s.roleLine} {beat.clock.replace(' ', '\u00a0')}.
        </p>
      </header>
      <VitalsStrip vitals={world.vitals} promise={promise} explain />
      {/* on this page the situation and the choice share one view */}
      <Dock
        modules={screen.modules}
        vitals={world.vitals}
        people={world.stakeholders}
        guessFor={actions.guess}
        first
        hotkeys={false}
        onPreview={(_, out) => setDraft(out)}
        onDraft={actions.setDraft}
        onCommit={actions.commit}
      >
        <header className="xp-ask">
          <h2 className="xp-serif xp-question">{beat.headline}</h2>
          <p className="xp-gist">{beat.gist}</p>
          <p className="mt-2 font-semibold text-[16px]">{screen.title}</p>
        </header>
      </Dock>
    </div>
  );
}
