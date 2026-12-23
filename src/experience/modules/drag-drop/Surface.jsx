// PLATFORM · Drag and Drop — "Papan Gelar" (the deployment board).
//
// Allocation as a diorama table: every target is a raised pad with its own
// object standing at the back (depot, flag post, desk, conveyor, beacon…)
// and a row of sockets — one per unit of capacity. Every item is a cream
// coin in the reserve tray (stacked when it has several units).
// Lift a coin and the board answers before you let go: each pad's lamp
// shows fit (cocok / kurang cocok / tidak bisa / penuh / bentrok), the
// hovered pad pulls the coin toward its next free socket, and the meters
// show the ghost of what this one unit will do. Let go and the coin springs
// into the socket; the pad's own readout and a rising delta show the
// consequence in place. Tap-tap and keyboard do the same without dragging.
//
// Props: { pack, mode: 'lab'|'arena'|'dock', onComplete, onReplay, vitals, onChange, onPreview }

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useMotionValue, useSpring, useVelocity, useTransform, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Undo2, RotateCcw, Zap, Lock, Check } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { normalize, FIT, signed } from './model';
import { Prop, TONE } from './Props';
import './drag-drop.css';
import { kOf } from '../kit/fit';
import { Person as Figure } from '../../people/Person';
import { glyph } from '../kit/glyphs';

const empty = (initial) => ({ where: { ...initial }, order: Object.keys(initial), pos: {} });
const isTouch = (e) => e.pointerType === 'touch' || e.pointerType === 'pen';

export default function DragDropSurface({ pack, mode = 'lab', onComplete, onChange, onPreview }) {
  const model = useMemo(() => normalize(pack), [pack]);
  const { units, targets, meters, snap, rules, unitByKey, targetById } = model;
  const reduce = useReducedMotion();
  const dock = mode === 'dock';

  const [board, setBoard] = useState(() => empty(model.initial));
  const [history, setHistory] = useState([]);
  const [moves, setMoves] = useState(0);
  const [hand, setHand] = useState(null); // { key, from, via: 'drag'|'tap' }
  const [hover, setHover] = useState(null); // target id | 'tray' | null
  const [landing, setLanding] = useState(null); // { key, x, y } — where the coin flies in from
  const [bump, setBump] = useState(null); // { target, text, n }
  const [pulse, setPulse] = useState(null); // { target, fx, n }
  const [returning, setReturning] = useState(false);
  const [locked, setLocked] = useState(false);
  const [say, setSay] = useState('');

  const boardRef = useRef(board);
  boardRef.current = board;
  const handRef = useRef(hand);
  handRef.current = hand;
  const movesRef = useRef(moves);
  movesRef.current = moves;
  const hoverRef = useRef(null);
  const drag = useRef(null);
  const padRefs = useRef({});
  const trayRef = useRef(null);
  const noteOn = useRef(0); // id of the landing line still waiting or heard (0: none)

  useEffect(() => {
    setBoard(empty(model.initial));
    setHistory([]);
    setMoves(0);
    setHand(null);
    setHover(null);
    setLocked(false);
    setSay('');
  }, [model]);

  // transient feedback clears itself
  useEffect(() => {
    if (!bump) return undefined;
    const id = setTimeout(() => setBump(null), 1000);
    return () => clearTimeout(id);
  }, [bump]);
  useEffect(() => {
    if (!pulse) return undefined;
    const id = setTimeout(() => setPulse(null), 1700);
    return () => clearTimeout(id);
  }, [pulse]);
  useEffect(() => {
    if (!landing) return undefined;
    const id = setTimeout(() => setLanding(null), 500);
    return () => clearTimeout(id);
  }, [landing]);

  /* ── derived ─────────────────────────────────────────────────────── */
  const now = useMemo(() => model.metersFor(board.where), [model, board.where]);
  const placed = units.filter((u) => board.where[u.key]).length;
  const invalid = useMemo(() => model.invalidOf(board.where), [model, board.where]);
  const clashTargets = useMemo(() => new Set(invalid.filter((x) => x.reason === 'conflict').map((x) => x.target_id)), [invalid]);
  const clashItems = useMemo(() => new Set(invalid.filter((x) => x.reason === 'conflict').map((x) => `${x.item_id}|${x.target_id}`)), [invalid]);

  const assess = useCallback(
    (key, tid, where = boardRef.current.where) => {
      const u = unitByKey[key];
      const t = targetById[tid];
      if (!u || !t) return null;
      if (where[key] === tid) return { k: 'here', label: 'Di sini', tone: 'info', ok: snap === 'free' };
      const n = units.filter((x) => x.key !== key && where[x.key] === tid).length;
      if (n >= t.capacity) return { k: 'full', label: 'Penuh', tone: 'off', note: `Kapasitas ${t.capacity} sudah terisi`, ok: false };
      const f = model.fitOf(u.item.id, tid);
      if (f.fit === 'blocked') return { k: 'blocked', label: rules.block_incompatible ? 'Tidak bisa' : 'Tidak cocok', tone: 'bad', note: f.note, ok: !rules.block_incompatible };
      const clash = model.clashWith(where, u.item.id, tid, key);
      if (clash) return { k: 'clash', label: 'Bentrok', tone: 'bad', note: clash.note, ok: true };
      return { k: f.fit, label: FIT[f.fit].label, tone: FIT[f.fit].tone, note: f.note || model.unitNote(u.item.id, tid), ok: true };
    },
    [model, unitByKey, targetById, units, rules.block_incompatible, snap]
  );

  // ghost of the unit in hand over the hovered target
  const ghost = useMemo(() => {
    if (!hand || !hover || hover === 'tray') {
      if (hand && hover === 'tray' && board.where[hand.key]) {
        const w = { ...board.where };
        delete w[hand.key];
        return { target: 'tray', values: model.metersFor(w) };
      }
      return null;
    }
    const a = assess(hand.key, hover);
    if (!a || !a.ok || a.k === 'here') return a ? { target: hover, a, values: null } : null;
    const w = { ...board.where, [hand.key]: hover };
    const values = model.metersFor(w);
    const n0 = model.occupants(board.where, hover).length;
    const bonus = model.bonuses(hover).find((b) => n0 < b.min_units && n0 + 1 >= b.min_units);
    return { target: hover, a, values, bonus };
  }, [hand, hover, board.where, model, assess]);

  /* ── output (Confluence schema) ──────────────────────────────────── */
  const output = useCallback(
    (b, confirmed = true) => {
      const placements = model.placementsOf(b.where);
      const invalid_placements = model.invalidOf(b.where).map(({ item_id, target_id, quantity, reason }) => ({ item_id, target_id, quantity, reason }));
      const action_data = { placements, invalid_placements, moves_count: movesRef.current, confirmed };
      const out = { module_type: 'drag_and_drop', feature_type: 'drag_and_drop', action_data, summary: { ...model.metersFor(b.where), clash: invalid_placements.length, at: placements.map((x) => `${x.item_id}>${x.target_id}`) }, captured_at: new Date().toISOString() };
      // the arena's resolvers read {assignments:[{item_id, zone_id, quantity}]} at the top level
      return dock ? { ...out, ...action_data, assignments: placements.map((p) => ({ item_id: p.item_id, zone_id: p.target_id, quantity: p.quantity })) } : out;
    },
    [model, dock]
  );

  const minPlaced = Math.min(rules.require_all ? units.length : Math.max(1, rules.min_placed ?? 1), units.length);
  const ready = !locked && placed >= minPlaced;

  const emit = useCallback(
    (b) => {
      if (!onChange) return;
      const n = units.filter((u) => b.where[u.key]).length;
      if (!n) return onChange(null);
      const o = output(b);
      onChange(n >= minPlaced ? o : { ...o, partial: true });
    },
    [onChange, output, units, minPlaced]
  );

  useEffect(() => {
    if (!onPreview) return;
    if (ghost?.values && hand) {
      const w = ghost.target === 'tray' ? { ...board.where } : { ...board.where, [hand.key]: ghost.target };
      if (ghost.target === 'tray') delete w[hand.key];
      onPreview(output({ ...board, where: w }, false));
    } else onPreview(placed ? output(board, false) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost?.target, ghost?.values, hand?.key]);

  /* ── state changes ───────────────────────────────────────────────── */
  const commitBoard = useCallback(
    (next, text) => {
      const prev = boardRef.current;
      setHistory((h) => [...h.slice(-30), prev]);
      setBoard(next);
      boardRef.current = next;
      setMoves((m) => m + 1);
      movesRef.current += 1;
      emit(next);
      if (text) setSay(text);
    },
    [emit]
  );

  /** free snap: where inside the bed the coin settles — nudged off other coins. */
  const freePos = (tid, point, key) => {
    const el = padRefs.current[tid]?.querySelector('.dd-bed');
    if (!el || !point) return null;
    const r = el.getBoundingClientRect();
    const mx = Math.min(0.4, 26 / r.width);
    const my = Math.min(0.4, 30 / r.height);
    const clampX = (v) => Math.min(1 - mx, Math.max(mx, v));
    const clampY = (v) => Math.min(1 - my - 0.08, Math.max(my, v));
    const b = boardRef.current;
    const others = units
      .filter((u) => u.key !== key && b.where[u.key] === tid)
      .map((u, i) => b.pos[u.key] ?? autoPos(i))
      .map((p) => ({ x: p.fx * r.width, y: p.fy * r.height }));
    const free = (x, y) => others.every((o) => Math.hypot(o.x - x, o.y - y) >= 50);
    const x0 = clampX((point.x - r.left) / r.width) * r.width;
    const y0 = clampY((point.y - r.top) / r.height) * r.height;
    if (free(x0, y0)) return { fx: x0 / r.width, fy: y0 / r.height };
    for (const rad of [52, 78, 104, 130])
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        const x = clampX((x0 + Math.cos(ang) * rad) / r.width) * r.width;
        const y = clampY((y0 + Math.sin(ang) * rad * 0.8) / r.height) * r.height;
        if (free(x, y)) return { fx: x / r.width, fy: y / r.height };
      }
    return { fx: x0 / r.width, fy: y0 / r.height };
  };

  const bounce = (tid, text) => {
    setBump({ target: tid, text, n: Date.now() });
    sfx.down();
    haptic([18, 30, 18]);
    setSay(text);
  };

  /** Try to put one unit on a target. Returns true when it landed. */
  const place = useCallback(
    (key, tid, point) => {
      const b = boardRef.current;
      const u = unitByKey[key];
      const t = targetById[tid];
      if (!u || !t || locked) return false;
      const a = assess(key, tid, b.where);
      if (!a) return false;
      if (a.k === 'here') {
        if (snap !== 'free' || !point) return false;
        const pos = freePos(tid, point, key);
        commitBoard({ ...b, pos: { ...b.pos, [key]: pos } });
        sfx.drop();
        return true;
      }
      if (!a.ok) {
        bounce(tid, a.k === 'full' ? `${t.label} penuh: ${t.capacity} dari ${t.capacity}` : `${u.item.label} tidak bisa ke ${t.label}${a.note ? ` · ${a.note}` : ''}`);
        return false;
      }
      const where = { ...b.where, [key]: tid };
      const order = [...b.order.filter((k) => k !== key), key];
      const pos = snap === 'free' ? { ...b.pos, [key]: (handRef.current?.via === 'tap' ? null : freePos(tid, point, key)) ?? autoPos(order.filter((k) => where[k] === tid).length - 1) } : b.pos;
      const before = model.metersFor(b.where);
      const after = model.metersFor(where);
      const fx = Object.fromEntries(meters.map((m) => [m.id, after[m.id] - before[m.id]]).filter(([, d]) => Math.abs(d) > 1e-9));
      const parts = meters.filter((m) => fx[m.id]).map((m) => `${signed(fx[m.id], m.digits)} ${m.label}`);
      commitBoard({ where, order, pos }, `${u.item.label} → ${t.label}${a.k === 'clash' ? ' · bentrok!' : ''}${parts.length ? ` · ${parts.join(', ')}` : ''}`);
      lastItem.current = u.item.id;
      if (point) setLanding({ key, x: point.x, y: point.y });
      setPulse({ target: tid, fx, n: Date.now() });
      if (a.k === 'clash') {
        sfx.spark();
        haptic([10, 40, 10]);
      } else {
        sfx.drop();
        haptic(12);
        if (a.k === 'strong') setTimeout(() => sfx.tick(), 90);
      }
      // one line per landing, a beat after the coin seats: a clash is called by the
      // system (voice plan: conflicts[].note, P1), else the effect this unit sets off
      // (placement_effects[].note, narrator, P1); deltas and fit labels stay text.
      // One line at a time: an effect landing while the last line is still waiting
      // or heard stays silent (a clash is always called). Clash and bonus
      // notes stay printed on the post; any other note is gone with the ghost, so
      // the caption carries its words
      const clash = a.k === 'clash';
      const line = clash ? model.clashWith(b.where, u.item.id, tid, key)?.line : model.landingNote(b.where, u.item.id, tid);
      if (line && (clash || !noteOn.current)) {
        const shown = clash || model.bonuses(tid).some((e) => e.note === line);
        const id = voice.say(line, {
          ...(clash ? { by: 'system', pri: 1, delay: 220 } : { by: 'narrator', pri: 1, delay: 260 }),
          caption: shown ? true : 'full',
          onEnd: () => {
            if (noteOn.current === id) noteOn.current = 0;
          },
        });
        if (id) noteOn.current = id;
      }
      return true;
    },
    [unitByKey, targetById, locked, assess, snap, model, meters, commitBoard]
  );

  const unplace = useCallback(
    (key, point) => {
      const b = boardRef.current;
      if (!b.where[key] || locked) return false;
      const t = targetById[b.where[key]];
      const where = { ...b.where };
      delete where[key];
      commitBoard({ where, order: b.order.filter((k) => k !== key), pos: b.pos }, `${unitByKey[key].item.label} kembali ke cadangan dari ${t?.label ?? ''}`);
      if (point) setLanding({ key, x: point.x, y: point.y });
      sfx.thud();
      haptic(8);
      return true;
    },
    [locked, targetById, unitByKey, commitBoard]
  );

  const undo = useCallback(() => {
    if (!history.length || locked) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev);
    boardRef.current = prev;
    emit(prev);
    setHand(null);
    setSay('Langkah terakhir diurungkan');
    sfx.whoosh();
  }, [history, locked, emit]);

  const resetBoard = useCallback(() => {
    if (locked || !placed) return;
    commitBoard({ where: {}, order: [], pos: {} }, 'Semua pion kembali ke cadangan');
    setHand(null);
    sfx.whoosh();
  }, [locked, placed, commitBoard]);

  // the next one is already in hand: every placement is one tap on a target.
  // Same kind first, so a stack goes out without looking back at the tray
  const lastItem = useRef(null);
  useEffect(() => {
    if (dock || locked || hand || returning) return;
    const free = units.filter((u) => !board.where[u.key]);
    const next = free.find((u) => u.item.id === lastItem.current) ?? free[0];
    if (next) setHand({ key: next.key, from: null, via: 'tap', auto: true });
  }, [dock, locked, hand, returning, units, board.where]);

  /* ── pointer drag ────────────────────────────────────────────────── */
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sx = useSpring(gx, reduce ? { stiffness: 5000, damping: 200 } : { stiffness: 900, damping: 52, mass: 0.6 });
  const sy = useSpring(gy, reduce ? { stiffness: 5000, damping: 200 } : { stiffness: 900, damping: 52, mass: 0.6 });
  const vx = useVelocity(sx);
  const tilt = useTransform(vx, [-1600, 0, 1600], reduce ? [0, 0, 0] : [-16, 0, 16]);

  const inside = (el, x, y) => {
    const r = el?.getBoundingClientRect();
    return Boolean(r) && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const hitTest = (x, y) => {
    // sticky layers sit above the pads when the board is scrolled
    if (inside(trayRef.current, x, y)) return 'tray';
    if (inside(rootRef.current?.querySelector('.dd-hud'), x, y)) return null;
    for (const t of targets) {
      const el = padRefs.current[t.id];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top - 8 && y <= r.bottom) return t.id;
    }
    return null;
  };

  const nextSocket = (tid) => {
    const el = padRefs.current[tid]?.querySelector('[data-next]');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  // edge auto-scroll while a coin is in hand (phones: pads above, tray below)
  const rootRef = useRef(null);
  const scrollLoop = (d) => {
    const step = () => {
      if (drag.current !== d || !d.started) return;
      const sc = d.scroller;
      if (sc && d.last) {
        const r = sc === window ? { top: 0, bottom: window.innerHeight } : sc.getBoundingClientRect();
        const y = d.last.y;
        const hud = rootRef.current?.querySelector('.dd-hud')?.getBoundingClientRect();
        const top = hud && hud.top <= r.top + 2 ? hud.bottom + 24 : r.top + 64;
        const bottom = r.bottom - 56;
        if (!d.armed && Math.hypot(d.last.x - d.sx, d.last.y - d.sy) > 48) d.armed = true;
        const v = y < top ? -Math.ceil((top - y) / 5) : d.armed && y > bottom ? Math.ceil((y - bottom) / 5) : 0;
        if (v) {
          if (sc === window) window.scrollBy(0, v);
          else sc.scrollTop += v;
          handlers.current.move({ clientX: d.last.x, clientY: d.last.y + (d.touch ? 34 : 0), synthetic: true });
        }
      }
      d.raf = requestAnimationFrame(step);
    };
    d.raf = requestAnimationFrame(step);
  };

  const handlers = useRef({});
  handlers.current.move = (e) => {
    const d = drag.current;
    if (!d) return;
    if (!e.synthetic) d.last = { x: e.clientX, y: e.clientY - (d.touch ? 34 : 0) };
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.started) {
      if (Math.hypot(dx, dy) < 6) return;
      d.started = true;
      gx.jump(d.origin.x);
      gy.jump(d.origin.y);
      sx.jump(d.origin.x);
      sy.jump(d.origin.y);
      setHand({ key: d.key, from: d.from, via: 'drag' });
      sfx.lift();
      haptic(8);
      d.scroller = rootRef.current?.closest('.xp-scroll') ?? window;
      scrollLoop(d);
    }
    const lift = d.touch ? 34 : 0;
    const px = e.clientX;
    const py = e.clientY - lift;
    const over = hitTest(px, py);
    if (over !== hoverRef.current) {
      hoverRef.current = over;
      setHover(over);
      if (over) sfx.tick();
    }
    let tx = px;
    let ty = py;
    if (over && over !== 'tray' && snap === 'slot') {
      const a = assess(d.key, over);
      const s = a?.ok && a.k !== 'here' ? nextSocket(over) : null;
      if (s) {
        tx += (s.x - tx) * 0.34;
        ty += (s.y - ty) * 0.34;
      }
    }
    d.point = { x: tx, y: ty };
    gx.set(tx);
    gy.set(ty);
  };
  handlers.current.up = () => {
    const d = drag.current;
    detach();
    drag.current = null;
    if (!d) return;
    if (d.raf) cancelAnimationFrame(d.raf);
    if (!d.started) return tapToken(d.key);
    const over = hoverRef.current;
    hoverRef.current = null;
    setHover(null);
    let ok = false;
    if (over === 'tray') ok = d.from ? unplace(d.key, d.point) : false;
    else if (over) ok = place(d.key, over, d.point);
    if (ok) return setHand(null);
    // fly back to where it was lifted from
    setReturning(true);
    gx.set(d.origin.x);
    gy.set(d.origin.y);
    if (!over) sfx.thud();
    setTimeout(() => {
      setHand(null);
      setReturning(false);
    }, reduce ? 60 : 260);
  };
  const onWinMove = useCallback((e) => handlers.current.move(e), []);
  const onWinUp = useCallback((e) => handlers.current.up(e), []);
  const detach = () => {
    window.removeEventListener('pointermove', onWinMove);
    window.removeEventListener('pointerup', onWinUp);
    window.removeEventListener('pointercancel', onWinUp);
  };
  useEffect(() => detach, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onTokenDown = (e, key) => {
    if (locked || returning) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { key, from: boardRef.current.where[key] ?? null, sx: e.clientX, sy: e.clientY, started: false, touch: isTouch(e), origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
  };

  /* ── tap / keyboard ──────────────────────────────────────────────── */
  const tapToken = (key) => {
    if (locked) return;
    // something from the tray is in hand: a tap on a placed coin means its pad
    const on = boardRef.current.where[key];
    if (on && handRef.current?.auto) return void tapPad(on);
    if (handRef.current?.key === key && !handRef.current.auto) {
      setHand(null);
      setHover(null);
      setSay('Batal mengangkat');
      return;
    }
    sfx.lift();
    haptic(6);
    const u = unitByKey[key];
    setSay(`${u.item.label} terangkat. Pilih petak${targets.length < 10 ? ` (1–${targets.length})` : ''}, Esc untuk batal.`);
    setHand({ key, from: boardRef.current.where[key] ?? null, via: 'tap', auto: !boardRef.current.where[key] });
  };

  const padCenter = (tid) => {
    const el = padRefs.current[tid]?.querySelector(snap === 'slot' ? '[data-next]' : '.dd-bed');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  const tapPad = (tid) => {
    if (!hand || hand.via !== 'tap') return;
    const p = padCenter(tid);
    const origin = document.querySelector(`[data-unit="${CSS.escape(hand.key)}"]`)?.getBoundingClientRect();
    if (place(hand.key, tid, origin ? { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 } : p)) {
      setHand(null);
      setHover(null);
    }
  };

  const tapTray = () => {
    if (!hand || hand.via !== 'tap' || !board.where[hand.key]) return;
    const origin = document.querySelector(`[data-unit="${CSS.escape(hand.key)}"]`)?.getBoundingClientRect();
    if (unplace(hand.key, origin ? { x: origin.left + origin.width / 2, y: origin.top + origin.height / 2 } : null)) setHand(null);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (locked) return;
      if (e.target?.closest?.('input,textarea,[contenteditable]')) return;
      if ((e.key === 'z' || e.key === 'Z') && !e.metaKey && !e.ctrlKey) return undo();
      if (!hand || hand.via !== 'tap') return;
      if (e.key === 'Escape') {
        setHand(null);
        setHover(null);
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= targets.length) {
        e.preventDefault();
        return tapPad(targets[n - 1].id);
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        tapTray();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ── commit ──────────────────────────────────────────────────────── */
  const commit = useCallback(() => {
    if (!ready) return;
    setLocked(true);
    setHand(null);
    sfx.commit();
    haptic([12, 40, 24]);
    const out = output(boardRef.current, true);
    setSay('Penempatan dikunci');
    setTimeout(() => onComplete?.(out), reduce ? 150 : 700);
  }, [ready, output, onComplete, reduce]);

  /* ── render ──────────────────────────────────────────────────────── */
  const inHand = hand ? unitByKey[hand.key] : null;
  const trayItems = model.items.map((it) => {
    const free = units.filter((u) => u.item.id === it.id && !board.where[u.key]);
    return { item: it, free };
  });
  const left = units.length - placed;
  const cols = Math.min(targets.length, 4);

  const forecastLine = () => {
    if (locked) return { tone: 'info', text: 'Penempatan dicatat.' };
    if (bump) return { tone: 'bad', head: 'Ditolak', chip: bump.text.includes('penuh') ? 'Penuh' : 'Tidak bisa', text: bump.text };
    if (inHand && ghost?.a && ghost.target !== 'tray') {
      const t = targetById[ghost.target];
      const parts = ghost.values ? meters.map((m) => ({ m, d: ghost.values[m.id] - now[m.id] })).filter((x) => Math.abs(x.d) > 1e-9) : [];
      return { tone: ghost.a.tone, head: `${inHand.item.label} → ${t.label}`, chip: ghost.a.label, text: ghost.a.note || (ghost.bonus ? `Bonus: ${ghost.bonus.note}` : ''), parts, bonus: ghost.bonus };
    }
    if (inHand && hover === 'tray') return { tone: 'ink', head: `${inHand.item.label} → cadangan`, text: board.where[inHand.key] ? 'Dikeluarkan dari petak' : 'Sudah di cadangan' };
    if (inHand) return { tone: 'ink', head: `${inHand.item.label} di tangan`, text: hand.via === 'tap' ? 'Ketuk tujuannya' : 'Lepas di tujuannya' };
    if (say) return { tone: 'ink', text: say };
    return { tone: 'ink', text: 'Ketuk satu di bawah, lalu ketuk tujuannya. Bisa juga diseret.' };
  };
  const fl = forecastLine();

  const table = (
    <div ref={rootRef} className={`dd-root ${locked ? 'is-locked' : ''} ${inHand ? 'has-hand' : ''}`} data-testid="dd-root">
      <div className="dd-hud">
      {meters.length > 0 && (
        <div className="dd-meters" style={{ '--n': meters.length }}>
          {meters.map((m) => (
            <Gauge key={m.id} m={m} value={now[m.id]} ghost={ghost?.values ? ghost.values[m.id] : null} />
          ))}
        </div>
      )}

      {!dock && <span className="sr-only" aria-live="polite">{say}</span>}
      {dock && <div className="dd-say" aria-live="polite" data-tone={fl.tone}>
        {fl.head && <span className="dd-say-head">{fl.head}</span>}
        {fl.chip && (
          <span className="dd-chip" data-tone={fl.tone}>
            {fl.chip}
          </span>
        )}
        {fl.parts?.map(({ m, d }) => (
          <span key={m.id} className="dd-delta xp-mono" data-good={(m.better === 'up') === d > 0 ? 'y' : 'n'}>
            {signed(d, m.digits)} {m.label}
          </span>
        ))}
        {fl.text && <span className="dd-say-text">{fl.text}</span>}
      </div>}
      </div>

      <div className="dd-table">
        <div className="dd-pads" style={{ '--cols': cols }}>
          {targets.map((t, i) => (
            <Pad
              key={t.id}
              dock={dock}
              t={t}
              index={i}
              model={model}
              board={board}
              hand={hand}
              hover={hover}
              assess={assess}
              snap={snap}
              clash={clashTargets.has(t.id)}
              clashItems={clashItems}
              bump={bump?.target === t.id ? bump : null}
              pulse={pulse?.target === t.id ? pulse : null}
              meters={meters}
              landing={landing}
              onLanded={() => setLanding(null)}
              onTokenDown={onTokenDown}
              onTokenKey={tapToken}
              onTap={() => tapPad(t.id)}
              onHover={(on) => hand?.via === 'tap' && setHover(on ? t.id : null)}
              padRef={(el) => (padRefs.current[t.id] = el)}
              reduce={reduce}
              locked={locked}
            />
          ))}
        </div>

        <div ref={trayRef} className="dd-tray" data-hover={hover === 'tray' ? 'y' : undefined} data-armed={hand && board.where[hand.key] ? 'y' : undefined} onClick={tapTray}>
          <div className="dd-tray-head">
            <span className="dd-tray-count">{dock ? (left ? `${left} belum ditempatkan` : 'Semua sudah ditempatkan') : hand?.via === 'tap' ? <><b>{inHand.item.label}</b> ditaruh di mana?</> : left ? '' : 'Ada yang mau dipindah? Ketuk dulu.'}</span>
            <span className="dd-tray-tools">
              <button type="button" className="dd-tool" onClick={(e) => (e.stopPropagation(), undo())} disabled={!history.length || locked} aria-label="Urungkan langkah terakhir (Z)" data-testid="dd-undo">
                <Undo2 size={14} /> <span>Urungkan</span>
              </button>
              <button type="button" className="dd-tool" onClick={(e) => (e.stopPropagation(), resetBoard())} disabled={!placed || locked} aria-label="Kembalikan semua ke cadangan">
                <RotateCcw size={14} />
              </button>
            </span>
          </div>
          <div className="dd-tray-row" hidden={!dock && !left}>
            {trayItems.map(({ item, free }) => (
              <div key={item.id} className="dd-stack" data-empty={free.length ? undefined : 'y'}>
                <div className="dd-stack-coins">
                  {free.length > 1 && <span className="dd-coin dd-coin-under" aria-hidden="true" />}
                  {free.length > 2 && <span className="dd-coin dd-coin-under2" aria-hidden="true" />}
                  {free.length ? (
                    <Token
                      key={free[0].key}
                      unit={free[0]}
                      big
                      count={free.length > 1 ? free.length : 0}
                      held={hand?.key === free[0].key}
                      dragging={hand?.key === free[0].key && hand.via === 'drag'}
                      landing={landing}
                      onLanded={() => setLanding(null)}
                      onDown={onTokenDown}
                      onKey={tapToken}
                      reduce={reduce}
                      locked={locked}
                      where="Cadangan"
                    />
                  ) : (
                    <span className="dd-coin dd-coin-empty" aria-hidden="true">
                      <Check size={14} />
                    </span>
                  )}
                </div>
                <div className="dd-stack-label">{item.label}</div>
                {item.meta && <div className="dd-stack-meta">{item.meta}</div>}
              </div>
            ))}
          </div>
        </div>

      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {hand?.via === 'drag' && inHand && (
              <motion.div className="dd-ghost" style={{ x: sx, y: sy, rotate: tilt }} initial={{ scale: 1, opacity: 1 }} animate={{ scale: returning ? 1 : 1.14, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }}>
                <div className="dd-ghost-in" data-tone={ghost?.a?.tone ?? (hover === 'tray' ? 'ink' : undefined)}>
                  <span className="dd-coin dd-coin-big dd-coin-lifted">
                    <Ink it={inHand.item} size={21} />
                  </span>
                  <span className="dd-ghost-tag">
                    {inHand.item.label}
                    {ghost?.a && <em data-tone={ghost.a.tone}>{ghost.a.label}</em>}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );

  if (dock) return table;

  const hint = rules.require_all ? (left ? `${left} lagi` : '') : placed < minPlaced ? `${minPlaced - placed} lagi` : '';
  const nInvalid = new Set(invalid.map((x) => `${x.item_id}|${x.target_id}`)).size;
  return (
    <ModuleStage
      title={pack?.title ?? 'Tempatkan'}
      prompt={pack?.prompt ?? model.prompt}
      wide
      footer={
        locked ? null : (
          <CommitBar ready={ready} hint={hint} label={pack?.commit ?? 'Putuskan'} onCommit={commit} note={nInvalid ? `${nInvalid} penempatan bentrok` : undefined} />
        )
      }
    >
      {table}
    </ModuleStage>
  );
}

const autoPos = (i) => {
  const cols = 3;
  return { fx: 0.2 + (i % cols) * 0.3, fy: 0.3 + Math.floor(i / cols) * 0.42 };
};

/* ── meters ─────────────────────────────────────────────────────────── */
function Gauge({ m, value, ghost }) {
  const span = m.max - m.min || 1;
  const pct = (v) => Math.max(0, Math.min(100, ((v - m.min) / span) * 100));
  const d = ghost != null ? ghost - value : 0;
  const moved = value - m.start;
  const good = (x) => (m.better === 'up' ? x > 0 : x < 0);
  const lo = Math.min(value, ghost ?? value);
  const hi = Math.max(value, ghost ?? value);
  return (
    <div className="dd-gauge" aria-label={`${m.label} ${value.toFixed(m.digits)}${m.unit ? ` ${m.unit}` : ''}`}>
      <div className="dd-gauge-top">
        <span className="xp-kicker dd-gauge-label">{m.label}</span>
        <span className="xp-mono dd-gauge-val">
          {value.toLocaleString('id-ID', { maximumFractionDigits: m.digits })}
          {m.unit && <small>{m.unit}</small>}
          {Math.abs(d) > 1e-9 ? (
            <b data-good={good(d) ? 'y' : 'n'}>{signed(d, m.digits)}</b>
          ) : Math.abs(moved) > 1e-9 ? (
            <i data-good={good(moved) ? 'y' : 'n'}>{signed(moved, m.digits)}</i>
          ) : null}
        </span>
      </div>
      <div className="dd-gauge-track">
        <motion.span className="dd-gauge-fill" animate={{ width: `${pct(value)}%` }} transition={{ type: 'spring', stiffness: 220, damping: 26 }} data-good={good(moved) ? 'y' : Math.abs(moved) < 1e-9 ? undefined : 'n'} />
        {Math.abs(d) > 1e-9 && <span className="dd-gauge-ghost" data-good={good(d) ? 'y' : 'n'} style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }} />}
        <span className="dd-gauge-start" style={{ left: `${pct(m.start)}%` }} />
      </div>
    </div>
  );
}

/* ── target pad ─────────────────────────────────────────────────────── */
function Pad({ dock, t, index, model, board, hand, hover, assess, snap, clash, clashItems, bump, pulse, meters, landing, onLanded, onTokenDown, onTokenKey, onTap, onHover, padRef, reduce, locked }) {
  const here = board.order.filter((k) => board.where[k] === t.id).map((k) => model.unitByKey[k]);
  const n = here.length;
  const a = hand ? assess(hand.key, t.id) : null;
  const isHover = hover === t.id;
  const cap = t.capacity;
  const finite = Number.isFinite(cap);
  const socketCount = finite ? cap : Math.max(n + 1, 4);
  const nextFree = a && a.ok && a.k !== 'here' && isHover ? n : -1;
  const fx = model.targetFx(board.where, t.id);
  const fxParts = meters.filter((m) => Math.abs(fx[m.id] ?? 0) > 1e-9).map((m) => ({ m, d: fx[m.id] }));
  const bonuses = model.bonuses(t.id);
  const lampTone = a ? TONE[a.tone] ?? TONE.ink : clash ? TONE.bad : n ? TONE.good : TONE.ink;
  const lit = Boolean(a) || n > 0 || clash;
  // what this one coin would do here, before it is put down: the first dial it moves
  const gain = (() => {
    if (!a?.ok || a.k === 'here') return null;
    const v0 = model.metersFor(board.where);
    const v1 = model.metersFor({ ...board.where, [hand.key]: t.id });
    const m = meters.find((x) => Math.abs(v1[x.id] - v0[x.id]) > 1e-9);
    return m ? <b>{`${signed(v1[m.id] - v0[m.id], m.digits)}${m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : ''}`}</b> : null;
  })();
  const tapMode = hand?.via === 'tap';
  const state = a ? a.k : clash ? 'clash' : n ? 'busy' : 'idle';

  const label = `${index + 1}. ${t.label}${t.hint ? `, ${t.hint}` : ''}. ${n}${finite ? ` dari ${cap}` : ''} terisi.${a ? ` ${a.label}${a.note ? `: ${a.note}` : ''}.` : ''}`;

  return (
    <motion.div
      ref={padRef}
      className="dd-pad"
      data-state={state}
      data-hover={isHover ? 'y' : undefined}
      data-kind={t.kind}
      data-testid={`dd-pad-${t.id}`}
      role={tapMode ? 'button' : 'group'}
      tabIndex={tapMode ? 0 : undefined}
      aria-label={label}
      onClick={tapMode ? onTap : undefined}
      onKeyDown={tapMode ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onTap()) : undefined}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      animate={bump && !reduce ? { x: [0, -7, 6, -4, 3, 0] } : isHover && a?.ok ? { y: -3, scale: 1.012 } : { x: 0, y: 0, scale: 1 }}
      transition={bump ? { duration: 0.38 } : { type: 'spring', stiffness: 420, damping: 26 }}
    >
      <div className="dd-pad-head">
        <Prop kind={t.kind} lit={lit} tone={lampTone} blink={clash || (a && a.tone === 'bad' && isHover)} n={n} className="dd-prop" />
        <div className="dd-pad-title">
          <div className="dd-pad-label">
            <span className="dd-key xp-mono" aria-hidden="true">
              {index + 1}
            </span>
            {t.label}
          </div>
          {(a?.note || t.hint) && <div className="dd-pad-hint" data-note={a?.note ? 'y' : undefined}>{a?.note || t.hint}</div>}
        </div>
        <div className="dd-cap xp-mono" data-full={finite && n >= cap ? 'y' : undefined}>
          {n}
          {finite && <small>/{cap}</small>}
        </div>
      </div>

      <AnimatePresence>
        {a && a.k !== 'here' && (
          <motion.div className="dd-fit" data-tone={a.tone} initial={{ opacity: 0, y: -4, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.14 }}>
            {a.k === 'clash' && <Zap size={11} />}
            {a.label}
            {gain}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="dd-bed" data-snap={snap}>
        {snap === 'slot' ? (
          <div className="dd-sockets">
            {Array.from({ length: socketCount }, (_, i) => {
              const u = here[i];
              const isNext = i === nextFree;
              return (
                <div key={i} className="dd-socket" data-next={isNext ? 'y' : undefined} data-tone={isNext ? a.tone : undefined} data-free={u ? undefined : 'y'}>
                  {u && (
                    <Token
                      key={u.key}
                      unit={u}
                      held={hand?.key === u.key}
                      dragging={hand?.key === u.key && hand.via === 'drag'}
                      clash={clashItems.has(`${u.item.id}|${t.id}`)}
                      landing={landing}
                      onLanded={onLanded}
                      onDown={onTokenDown}
                      onKey={onTokenKey}
                      reduce={reduce}
                      locked={locked}
                      where={t.label}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="dd-free">
            {here.map((u, i) => {
              const p = board.pos[u.key] ?? autoPos(i);
              return (
                <div key={u.key} className="dd-free-spot" style={{ left: `${p.fx * 100}%`, top: `${p.fy * 100}%` }}>
                  <Token
                    unit={u}
                    held={hand?.key === u.key}
                    dragging={hand?.key === u.key && hand.via === 'drag'}
                    clash={clashItems.has(`${u.item.id}|${t.id}`)}
                    landing={landing}
                    onLanded={onLanded}
                    onDown={onTokenDown}
                    onKey={onTokenKey}
                    reduce={reduce}
                    locked={locked}
                    where={t.label}
                    named
                  />
                </div>
              );
            })}
            {!n && <span className="dd-free-empty">{finite ? `muat ${cap}` : 'area bebas'}</span>}
          </div>
        )}
      </div>

      <div className="dd-pad-foot">
        {clash ? (
          <span className="dd-foot-bad">
            <Zap size={11} /> {model.conflictsIn(board.where, t.id)[0]?.note || 'Bentrok'}
          </span>
        ) : dock && fxParts.length ? (
          fxParts.map(({ m, d }) => (
            <span key={m.id} className="xp-mono dd-foot-fx" data-good={(m.better === 'up') === d > 0 ? 'y' : 'n'}>
              {signed(d, m.digits)} {m.label}
            </span>
          ))
        ) : (
          null
        )}
        {bonuses.map((b, i) => (
          <span key={i} className="dd-bonus" data-on={n >= b.min_units ? 'y' : undefined} title={b.note}>
            {n >= b.min_units ? <Check size={10} /> : <span className="xp-mono">{n}/{b.min_units}</span>} {b.note || 'Bonus'}
          </span>
        ))}
      </div>

      <AnimatePresence>
        {bump && (
          <motion.div key={bump.n} className="dd-bump" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            {bump.text.includes('penuh') ? 'Penuh' : 'Ditolak'}
          </motion.div>
        )}
      </AnimatePresence>
      {pulse && !reduce && (
        <div key={pulse.n} className="dd-pulse" aria-hidden="true">
          {meters
            .filter((m) => pulse.fx[m.id])
            .slice(0, 3)
            .map((m, i) => (
              <span key={m.id} className="wm-rise xp-mono" data-good={(m.better === 'up') === pulse.fx[m.id] > 0 ? 'y' : 'n'} style={{ animationDelay: `${i * 90}ms` }}>
                {signed(pulse.fx[m.id], m.digits)} {m.label}
              </span>
            ))}
        </div>
      )}
    </motion.div>
  );
}

/* ── coin token ─────────────────────────────────────────────────────── */
// a token that is a person (content says kind:'person', or its meta is a role) wears a face
const ROLE = /backend|frontend|devops|sales|support|ceo|cto|cfo|manager|koordinator|relawan|dokter|perawat|sopir|kurir|teknisi|analis|staf|engineer|designer|desainer|operator|guru|petugas|pm\b|qa\b/i;
const isPerson = (it) => it.kind === 'person' || (it.kind == null && (ROLE.test(it.meta ?? '') || it.label === 'Kamu'));

function Ink({ it, size }) {
  const G = it.glyph && glyph(it.glyph);
  return G ? <G size={size} strokeWidth={2} color="#1a1915" aria-hidden /> : <span className="dd-coin-ink">{it.initials}</span>;
}

function Token({ unit, big, count, held, dragging, clash, landing, onLanded, onDown, onKey, reduce, locked, where, named }) {
  const ref = useRef(null);
  const controls = useAnimationControls();
  useLayoutEffect(() => {
    if (!landing || landing.key !== unit.key || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const kz = kOf(ref.current);
    const dx = (landing.x - (r.left + r.width / 2)) / kz;
    const dy = (landing.y - (r.top + r.height / 2)) / kz;
    onLanded();
    if (reduce) return;
    controls.set({ x: dx, y: dy, scale: 1.14 });
    controls.start({ x: 0, y: 0, scale: [1.14, 0.92, 1], transition: { x: { type: 'spring', stiffness: 520, damping: 30 }, y: { type: 'spring', stiffness: 520, damping: 30 }, scale: { duration: 0.42, times: [0, 0.6, 1] } } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const it = unit.item;
  return (
    <motion.button
      ref={ref}
      type="button"
      animate={controls}
      className={`dd-token ${big ? 'is-big' : ''}`}
      data-unit={unit.key}
      data-held={held ? 'y' : undefined}
      data-dragging={dragging ? 'y' : undefined}
      data-clash={clash ? 'y' : undefined}
      data-testid="dd-token"
      disabled={locked}
      aria-pressed={held}
      aria-label={`${it.label}${it.meta ? `, ${it.meta}` : ''}${count ? `, ${count} unit` : ''}. Di ${where}. Enter untuk mengangkat.`}
      onPointerDown={(e) => onDown(e, unit.key)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), e.stopPropagation(), onKey(unit.key))}
      onClick={(e) => e.stopPropagation()}
    >
      <span className={`dd-coin ${big ? 'dd-coin-big' : ''}`}>
        {isPerson(it) ? (
          <span className="absolute inset-[3px] rounded-full overflow-hidden grid place-items-center" aria-hidden>
            <Figure who={{ id: it.id, name: it.label, role: it.meta }} mood={clash ? -0.5 : held || dragging ? 0.45 : 0.15} size={big ? 46 : 36} round />
          </span>
        ) : (
          <Ink it={it} size={big ? 21 : 16} />
        )}
        {clash && (
          <span className="dd-coin-zap">
            <Zap size={9} />
          </span>
        )}
      </span>
      {count > 1 && <span className="dd-count xp-mono">×{count}</span>}
      {named && <span className="dd-token-name">{it.label}</span>}
    </motion.button>
  );
}
