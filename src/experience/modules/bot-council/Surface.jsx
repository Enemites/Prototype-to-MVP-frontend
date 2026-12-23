// PLATFORM · Bot Council — "Meja Dewan".
//
// Several advisors who disagree sit at one table. Tapping one follows them and
// opens what is behind their advice: evidence, one question back, and the
// colleague they could be combined with. Or follow nobody. A hold commits; the
// room reacts in place.
//
// mode 'lab'  → full stage with its own hold-to-commit
// mode 'arena'→ same as lab (full-screen moment)
// mode 'dock' → no stage, no commit; reports onChange (partial) + onPreview

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { Chamber } from './Chamber';
import { ClaimBoard } from './Board';
import { Counsel, Followed, Neither } from './Counsel';
import { normalize, outputOf, readiness, synthesisFor, decisionOf } from './model';
import './bot-council.css';
import { layoutWidth } from '../kit/fit';
import { voice } from '../../voice/engine';

const EMPTY = { selected: null, inspected: [], followed: [], rejected: [], challenged: [], conf: {}, pinned: [], custom: '', rejectAll: false, deferred: false };
const add = (list, id) => (list.includes(id) ? list : [...list, id]);
const drop = (list, id) => list.filter((x) => x !== id);

function useWidth(ref) {
  const [w, setW] = useState(1024);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    setW(layoutWidth(ref.current));
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

export default function BotCouncil({ pack, mode = 'lab', onComplete, vitals, onChange, onPreview }) {
  const model = useMemo(() => normalize(pack, vitals), [pack, vitals]);
  const [st, setSt] = useState(EMPTY);
  const [hover, setHover] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [done, setDone] = useState(false);
  const wrap = useRef(null);
  const width = useWidth(wrap);
  const narrow = width < 680;
  const dock = mode === 'dock';
  const sent = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const byId = (id) => model.advisors.find((a) => a.id === id);
  const patch = (fn) => setSt((s) => ({ ...s, ...fn(s) }));

  // the stance the player asked to hear; closing the card (tap again, ×, Esc) cuts it off
  const listening = useRef(0);
  const hush = useCallback(() => {
    voice.cancel(listening.current); // dropped if still waiting, faded if heard
    listening.current = 0;
  }, []);

  // tapping an advisor follows them; tapping them again lets go
  const select = useCallback(
    (id) => {
      if (done) return;
      const off = st.selected === id && st.followed.includes(id);
      setSt((s) => ({ ...s, selected: off ? null : id, followed: off ? [] : [id], rejected: drop(s.rejected, id), rejectAll: false, deferred: false, inspected: add(s.inspected, id) }));
      off ? sfx.down() : sfx.drop();
      haptic(off ? 6 : [8, 24, 12]);
      // the advisor says their stance (voice plan: advisors[].stance, character, P3)
      const a = model.advisors.find((x) => x.id === id);
      hush();
      if (!off && a?.stance) listening.current = voice.say(a.stance, { by: 'character', who: a, pri: 3 }) ?? 0;
    },
    [done, model, st.selected, st.followed, hush]
  );

  const follow = (id) => {
    if (done || !id) return;
    patch((s) => ({ followed: [id], rejected: drop(s.rejected, id), rejectAll: false, deferred: false, selected: id, inspected: add(s.inspected, id) }));
    sfx.drop();
    sfx.up();
    haptic([10, 30, 14]);
  };
  const unfollow = () => {
    patch(() => ({ followed: [] }));
    sfx.down();
  };
  const onSeal = (id) => (id ? follow(id) : unfollow());
  const combine = (id, other) => {
    if (done) return;
    patch((s) => {
      const first = other ?? s.followed[0];
      if (!first || !synthesisFor(model, first, id)) return {};
      const on = s.followed.length === 2 && s.followed.includes(id) && s.followed.includes(first);
      return { followed: on ? [id] : [id, first], rejected: drop(s.rejected, id), inspected: add(add(s.inspected, id), first), rejectAll: false, deferred: false };
    });
    sfx.spark();
    haptic([8, 20, 8]);
  };
  const reject = (id) => {
    if (done) return;
    patch((s) => {
      const on = s.rejected.includes(id);
      return { rejected: on ? drop(s.rejected, id) : [...s.rejected, id], followed: on ? s.followed : drop(s.followed, id), rejectAll: false };
    });
    sfx.swipe();
    haptic(10);
  };
  const rejectAll = () => {
    patch((s) => ({ rejectAll: !s.rejectAll, followed: [], selected: null, deferred: false }));
    sfx.down();
    haptic([12, 30, 12]);
  };
  const defer = () => {
    patch((s) => ({ deferred: !s.deferred, followed: [], selected: null, rejectAll: false }));
    sfx.whoosh();
  };
  const challenge = (id) => {
    const a = byId(id);
    if (!a?.challenge) return;
    patch((s) => ({ challenged: add(s.challenged, id), inspected: add(s.inspected, id), conf: { ...s.conf, [id]: a.challenge.after } }));
    sfx.spark();
    setTimeout(() => (a.challenge.after < a.confidence ? sfx.down() : sfx.up()), 260);
    // the advisor answers the challenge out loud (voice plan: challenge.response, character, P1)
    voice.say(a.challenge.response, { by: 'character', who: a, pri: 1, delay: 280 });
  };
  const { ready, hint } = readiness(model, st);

  // dock: report the draft and previews to the arena
  useEffect(() => {
    if (!dock) return;
    onChange?.(decisionOf(st) ? outputOf(model, st, { partial: !ready }) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, ready, dock]);
  const ghost = dragOver ?? hover ?? (st.followed.length ? null : st.selected);
  useEffect(() => {
    if (!onPreview) return;
    if (ghost && !st.followed.includes(ghost)) onPreview(outputOf(model, { ...st, followed: [ghost], rejectAll: false, deferred: false }, { partial: true }));
    else onPreview(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost]);

  // Esc closes the card
  useEffect(() => {
    const k = (e) => {
      if (e.key !== 'Escape') return;
      hush();
      setSt((s) => ({ ...s, selected: null }));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [hush]);

  // the room answers the decree (voice plan: reaction.followed / reaction.rejected, character, P1):
  // the followed advisor first, then, chained, at most one advisor left out (rejected first,
  // else the most confident one not followed); nothing fires after unmount or a scene stop
  const react = (s) => {
    const conf = (a) => s.conf[a.id] ?? a.confidence;
    const first = model.advisors.find((a) => a.id === s.followed[0] && a.reaction?.followed) ?? null;
    const left = model.advisors.filter((a) => !s.followed.includes(a.id) && a.reaction?.rejected);
    const turnedDown = left.filter((a) => s.rejectAll || s.rejected.includes(a.id));
    const pool = turnedDown.length ? turnedDown : first ? left : [];
    const other = [...pool].sort((x, y) => conf(y) - conf(x))[0] ?? null;
    // the words show in a desk bubble only on wide screens, only for the followed and the
    // rejected, and only until the result sheet slides in; anywhere else the caption carries them
    const cap = (inBubble, late) => (inBubble && !narrow && !late ? true : 'full');
    const next = (delay, late) => {
      if (!alive.current || !other) return;
      voice.say(other.reaction.rejected, { by: 'character', who: other, pri: 1, delay, caption: cap(s.rejectAll || s.rejected.includes(other.id), late) });
    };
    if (!first) return next(380, false);
    // onEnd comes once per accepted line, heard or not: the chain goes on, unless the scene stopped
    const id = voice.say(first.reaction.followed, { by: 'character', who: first, pri: 1, delay: 380, caption: cap(true, false), onEnd: ({ reason }) => reason !== 'stop' && next(200, true) });
    if (id == null) next(380, false); // the first line was not taken (heard a moment ago): the second still answers
    return undefined;
  };

  const commit = () => {
    if (sent.current || !ready) return;
    sent.current = true;
    setDone(true);
    setSt((s) => ({ ...s, selected: null }));
    sfx.stamp();
    haptic([20, 50, 30]);
    react(st);
    const out = outputOf(model, st);
    setTimeout(() => onComplete?.(out), 1100);
  };

  const lead = byId(st.selected) ?? byId(st.followed[0]);
  const neither = <Neither model={model} st={st} onRejectAll={rejectAll} onDefer={defer} />;
  const body = (
    <div ref={wrap} className="bc-root" data-narrow={narrow || undefined}>
      <div className="bc-frame">
        <Chamber
          model={model}
          st={st}
          narrow={narrow}
          ghost={ghost}
          dragOver={dragOver}
          setDragOver={setDragOver}
          done={done}
          onSelect={select}
          onHover={setHover}
          onSeal={onSeal}
          onReject={reject}
          onFollow={follow}
          onCombine={combine}
        />
      </div>
      {narrow ? (
        <div className="mt-2.5">
          <Counsel model={model} st={st} done={done} onSelect={select} onChallenge={challenge} onCombine={combine}>
            {!done && <li className="!bg-transparent">{neither}</li>}
          </Counsel>
        </div>
      ) : (
        <div className="mt-3 bc-under" data-lead={lead ? true : undefined}>
          {lead && <Followed model={model} st={st} a={lead} done={done} onChallenge={challenge} onCombine={combine} />}
          <ClaimBoard model={model} st={st} ghostId={ghost} onHover={setHover} />
          {!done && neither}
        </div>
      )}
    </div>
  );

  if (dock) return <MotionConfig reducedMotion="user">{body}</MotionConfig>;

  const names = st.followed.map((id) => byId(id)?.name).filter(Boolean);
  const label = st.deferred ? 'Tunda dulu' : st.rejectAll ? 'Tolak semua saran' : names.length === 2 ? `Gabungkan ${names[0]} dan ${names[1]}` : `Ikuti ${names[0] ?? ''}`;
  return (
    <MotionConfig reducedMotion="user">
      <ModuleStage title={model.title} prompt={model.prompt} footer={done ? null : <CommitBar ready={ready} hint={hint} label={label} onCommit={commit} />} wide>
        {body}
      </ModuleStage>
    </MotionConfig>
  );
}
