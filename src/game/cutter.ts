import { shotRadius } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { fan, shoot } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Clear-Cutter (plan 04 §6): a forest machine rolling along the floor of the field, half hidden in the
 * control zone. Its fight runs in three phases, each with its own target and its own attacks (changed
 * 2026-12-06 from three parts that could all be hit at once):
 *
 * 1. **Sägen** – the two saw blades are the targets. The arms take turns: an arm swings up and throws a fan
 *    of sawdust sparks, or draws back and hurls its blade like a boomerang along a dashed line; the flying
 *    blade can be hit (the zone flies with it) and hurts the cloud.
 * 2. **Brandrodung** – both saws down: the burner on the back lights up and is the target. It sweeps a
 *    stream of flames across the field (the arc is shown first), and sets the undergrowth alight: a line of
 *    three ember sprites rises.
 * 3. **Kahlschlag** – the burner down: the cab's armour falls, the cab is the target and the machine races
 *    left and right at full throttle. It pushes a wall of sparks up the field with one gap (buds sprout in
 *    the gap first, as a hint), and blows rings of sparks from its exhaust, turned a little each time.
 *
 * Every attack is announced for `TELEGRAPH` s. Hit points (×10 scale) are a starting value for playtests.
 */
export const PART_HP = 4000;
export type CutterPartId = 'sawL' | 'sawR' | 'burner' | 'cab';
export const CUTTER_PARTS = [
  { id: 'sawL', dx: -96, y: 505, r: 27 },
  { id: 'sawR', dx: 96, y: 505, r: 27 },
  { id: 'burner', dx: 50, y: 520, r: 20 },
  { id: 'cab', dx: 0, y: 568, r: 32 },
] as const;
export const CUTTER_HP = CUTTER_PARTS.length * PART_HP;
/** The cab: armoured (stops shots) until the burner is down, then the last target. */
export const CAB = { y: 568, r: 32 };
/** Health fractions where phase 2 and phase 3 begin, for the boss bar's marks. */
export const CUTTER_MARKS = [2 / 4, 1 / 4];
/** Seconds an attack is announced before it comes. */
export const TELEGRAPH = 0.7;
/** Seconds between attacks in each phase (phase 1 with one saw left: `SAW_ALONE`). */
export const ATTACK_GAP = [1.5, 2.1, 1.9];
export const SAW_ALONE = 1.05;
/** The machine rolls this far left and right of the field's centre (phase 3: full throttle). */
const ROLL = [50, 50, 115];
const ROLL_SPEED = [0.5, 0.5, 0.95];

/** The thrown saw blade: out along the line for `BLADE_OUT` s (slowing down), then back to its arm. */
export const BLADE_OUT = 0.85;
export const BLADE_BACK = 0.75;
export const BLADE_RANGE = 360;
export const BLADE_R = 16;
/** The flame sweep: an arc of `SWEEP_ARC` around the cloud's direction, `SWEEP_TIME` s, a flame every `SWEEP_EVERY` s. */
export const SWEEP_ARC = 1.3;
export const SWEEP_TIME = 1.3;
export const SWEEP_EVERY = 0.075;
/** The spark wall of phase 3: its gap, and the distance between its sparks. */
export const WALL_GAP = 84;
const WALL_STEP = 22;

export interface CutterPart extends BossPart {
  id: CutterPartId;
  /** Offset from the machine's centre. */
  dx: number;
}

export type CutterAttack = 'dust' | 'blade' | 'sweep' | 'seed' | 'wall' | 'ring';

export interface CutterState {
  parts: CutterPart[];
  /** Seconds to the next announcement, the announced attack (and by which part, and where it goes), and a turn counter. */
  cd: number;
  tele: { attack: CutterAttack; id: CutterPartId; left: number; a?: number; x?: number; y?: number; gap?: number } | null;
  turn: number;
  /** The arm that threw sawdust last and the seconds since (it swings up for a moment). */
  swing: { id: CutterPartId; t: number } | null;
  /** A saw blade in flight: from where, to where, seconds since the throw. */
  blades: { id: CutterPartId; x0: number; y0: number; tx: number; ty: number; t: number }[];
  /** The flame sweep running now: start and end direction, seconds since it began, seconds to the next flame. */
  sweep: { a0: number; a1: number; t: number; emit: number } | null;
  ringTurn: number;
  /** The phase of the last step: a new phase begins with a short breath. */
  lastPhase: number;
}

export function createCutter(): Boss {
  const parts: CutterPart[] = CUTTER_PARTS.map((p) => ({ id: p.id, dx: p.dx, x: FIELD_W / 2 + p.dx, y: p.y, r: p.r, hp: PART_HP, maxHp: PART_HP }));
  const core: BossPart = { x: FIELD_W / 2, y: CAB.y, r: CAB.r, hp: CUTTER_HP, maxHp: CUTTER_HP };
  return {
    kind: 'cutter', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    cut: { parts, cd: 1.5, tele: null, turn: 0, swing: null, blades: [], sweep: null, ringTurn: 0, lastPhase: 0 },
  };
}

export const cutPart = (b: Boss, id: CutterPartId): CutterPart => b.cut!.parts.find((p) => p.id === id)!;
const up = (b: Boss, id: CutterPartId) => cutPart(b, id).hp > 0;

/** The boss's health is the sum of its parts', for the one health bar. */
export function syncCutter(b: Boss): void {
  b.core.hp = b.cut!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** 0 Sägen (a saw is up), 1 Brandrodung (the burner is up), 2 Kahlschlag (only the cab is left). */
export function cutterPhase(b: Boss): number {
  return up(b, 'sawL') || up(b, 'sawR') ? 0 : up(b, 'burner') ? 1 : 2;
}

/** Where an arm's blade sits when it is not flying (the arm's own place). */
export const armAt = (b: Boss, p: CutterPart) => ({ x: b.x + p.dx, y: CUTTER_PARTS.find((q) => q.id === p.id)!.y });

/** Targets that can be hit: the phase's target(s) only; a flying blade takes its zone along. */
export function cutterZones(b: Boss): BossZone[] {
  const ids: CutterPartId[] = [['sawL', 'sawR'], ['burner'], ['cab']][cutterPhase(b)] as CutterPartId[];
  return b.cut!.parts.filter((p) => p.hp > 0 && ids.includes(p.id)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The cab's armour stops shots until the burner is down. */
export function cutterShield(b: Boss): { x: number; y: number; r: number } | null {
  return b.core.hp > 0 && cutterPhase(b) < 2 ? { x: b.x, y: CAB.y, r: CAB.r } : null;
}

/** What hurts the cloud besides the shots: the flying saw blades. */
export function cutterHazards(b: Boss): { x: number; y: number; r: number }[] {
  return b.cut!.blades.map((bl) => cutPart(b, bl.id)).filter((p) => p.hp > 0).map((p) => ({ x: p.x, y: p.y, r: BLADE_R }));
}

const aim = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);
const clampX = (x: number, m: number) => Math.min(FIELD_W - m, Math.max(m, x));

/** The next attack and the part that makes it, and where it will go (fixed when announced, so it can be read). */
function announce(w: World, b: Boss): NonNullable<CutterState['tele']> {
  const c = b.cut!;
  const phase = cutterPhase(b);
  const turn = c.turn++;
  if (phase === 0) {
    // the arms take turns, every third attack is a thrown blade (an arm whose blade is still out throws sawdust)
    const saws = c.parts.filter((p) => (p.id === 'sawL' || p.id === 'sawR') && p.hp > 0);
    const saw = saws[turn % saws.length];
    const flying = c.blades.some((bl) => bl.id === saw.id);
    if (turn % 3 === 2 && !flying) {
      const at = armAt(b, saw);
      const a = aim(w, at.x, at.y);
      const d = Math.min(BLADE_RANGE, Math.hypot(w.player.x - at.x, w.player.y - at.y) + 30);
      return { attack: 'blade', id: saw.id, left: TELEGRAPH, a, x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d };
    }
    return { attack: 'dust', id: saw.id, left: TELEGRAPH };
  }
  if (phase === 1) {
    const burner = cutPart(b, 'burner');
    return turn % 2 === 0 ? { attack: 'sweep', id: 'burner', left: TELEGRAPH, a: aim(w, burner.x, burner.y) } : { attack: 'seed', id: 'burner', left: TELEGRAPH, x: clampX(b.x + (w.rand() - 0.5) * 160, 70) };
  }
  // the wall's gap lies near the cloud, a little to one side by chance
  return turn % 2 === 0 ? { attack: 'wall', id: 'cab', left: TELEGRAPH, gap: clampX(w.player.x + (w.rand() - 0.5) * 140, WALL_GAP / 2 + 6) } : { attack: 'ring', id: 'cab', left: TELEGRAPH };
}

function strike(w: World, b: Boss, t: NonNullable<CutterState['tele']>): void {
  const c = b.cut!;
  const p = cutPart(b, t.id);
  if (p.hp <= 0) return;
  if (t.attack === 'dust') {
    const at = armAt(b, p);
    c.swing = { id: p.id, t: 0 };
    fan(w, at.x, at.y - 22, aim(w, at.x, at.y), 5, 0.9, 90);
  } else if (t.attack === 'blade') {
    const at = armAt(b, p);
    c.blades.push({ id: p.id, x0: at.x, y0: at.y, tx: t.x!, ty: t.y!, t: 0 });
  } else if (t.attack === 'sweep') {
    // the stream starts on one side of the cloud and sweeps over it to the other, alternating
    const dir = c.ringTurn++ % 2 ? 1 : -1;
    c.sweep = { a0: t.a! - (dir * SWEEP_ARC) / 2, a1: t.a! + (dir * SWEEP_ARC) / 2, t: 0, emit: 0 };
  } else if (t.attack === 'seed') {
    for (let i = -1; i <= 1; i++) addEnemy(w, makeEnemy('emberSprite', t.x! + i * 50, FIELD_H + 17));
  } else if (t.attack === 'wall') {
    const v = 58;
    for (let x = 10; x <= FIELD_W - 10; x += WALL_STEP) if (Math.abs(x - t.gap!) > WALL_GAP / 2) w.enemyShots.push({ x, y: FIELD_H - 30, vx: 0, vy: -v * w.stats.enemyShotSpeed, r: shotRadius(w.campaign) });
  } else {
    // a ring over the upper half from the exhaust, turned half a step every time so the lanes move
    const shift = c.ringTurn++ % 2 ? Math.PI / 20 : -Math.PI / 20;
    for (let i = 0; i < 9; i++) shoot(w, p.x + 18, CAB.y - CAB.r - 10, -Math.PI + (i + 0.5) * (Math.PI / 9) + shift, 64);
    // and an aimed pair, so standing still does not help
    fan(w, p.x + 18, CAB.y - CAB.r - 10, aim(w, p.x + 18, CAB.y - CAB.r), 2, 0.22, 105);
  }
}

/** Ease of a blade's flight: fast out, slowing at the far end, then faster back. */
const easeOut = (k: number) => 1 - (1 - k) * (1 - k);

/** Three phases with their own target and attacks; see the comment at the top. */
export function stepCutter(w: World, b: Boss, dt: number): void {
  const c = b.cut!;
  syncCutter(b);
  const phase = cutterPhase(b);
  b.phase = phase;
  if (phase !== c.lastPhase) {
    // a new phase: what was announced or running stops, a short breath, then the new target's attacks
    c.lastPhase = phase;
    c.tele = null;
    c.sweep = null;
    c.cd = 1.4;
  }
  b.x = FIELD_W / 2 + Math.sin(b.t * ROLL_SPEED[phase]) * ROLL[phase];
  b.core.x = b.x;
  for (const p of c.parts) {
    const at = armAt(b, p);
    p.x = at.x;
    p.y = at.y;
  }
  if (c.swing) {
    c.swing.t += dt;
    if (c.swing.t > 0.5) c.swing = null;
  }

  // flying blades: out along the line, then back to the arm (which has moved on); a downed arm's blade is gone
  for (const bl of c.blades) bl.t += dt;
  c.blades = c.blades.filter((bl) => bl.t < BLADE_OUT + BLADE_BACK && up(b, bl.id));
  for (const bl of c.blades) {
    const p = cutPart(b, bl.id);
    const home = armAt(b, p);
    if (bl.t < BLADE_OUT) {
      const k = easeOut(bl.t / BLADE_OUT);
      p.x = bl.x0 + (bl.tx - bl.x0) * k;
      p.y = bl.y0 + (bl.ty - bl.y0) * k;
    } else {
      const k = (bl.t - BLADE_OUT) / BLADE_BACK;
      const kk = k * k;
      p.x = bl.tx + (home.x - bl.tx) * kk;
      p.y = bl.ty + (home.y - bl.ty) * kk;
    }
  }

  // the flame sweep: a stream of flames whose direction turns from a0 to a1
  if (c.sweep) {
    const s = c.sweep;
    const burner = cutPart(b, 'burner');
    s.t += dt;
    s.emit -= dt;
    while (s.emit <= 0 && s.t <= SWEEP_TIME && burner.hp > 0) {
      s.emit += SWEEP_EVERY;
      shoot(w, burner.x, burner.y - 26, s.a0 + (s.a1 - s.a0) * Math.min(1, s.t / SWEEP_TIME), 150);
    }
    if (s.t > SWEEP_TIME || burner.hp <= 0) c.sweep = null;
  }

  if (c.tele) {
    c.tele.left -= dt;
    if (c.tele.left > 0) return;
    const t = c.tele;
    c.tele = null;
    strike(w, b, t);
    const saws = c.parts.filter((p) => (p.id === 'sawL' || p.id === 'sawR') && p.hp > 0).length;
    c.cd = phase === 0 && saws === 1 ? SAW_ALONE : ATTACK_GAP[phase];
    if (t.attack === 'sweep') c.cd += SWEEP_TIME;
    return;
  }
  c.cd -= dt;
  if (c.cd > 0) return;
  c.tele = announce(w, b);
  // the wall's buds sprout in its gap while it is announced: they show where to fly
  if (c.tele.attack === 'wall') for (const dx of [-16, 16]) addEnemy(w, makeEnemy('bud', c.tele.gap! + dx, FIELD_H + 15));
}

/**
 * Test aid and boss test (`?bossHp=`): the remaining share of the hit points sits in the parts that fall
 * last, so a share of 0.4 starts in phase 2 with the burner hurt.
 */
export function setCutterHealth(b: Boss, share: number): void {
  let left = CUTTER_HP * share;
  for (const p of [...b.cut!.parts].reverse()) {
    p.hp = Math.min(p.maxHp, left);
    left -= p.hp;
  }
  syncCutter(b);
}
