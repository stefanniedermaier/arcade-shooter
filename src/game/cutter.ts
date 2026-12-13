import { FIELD_H, FIELD_W } from './field';
import { fan } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Clear-Cutter (plan 04 §6): a forest machine rolling along the floor of the field, half hidden in the
 * control zone. Its fight runs in three phases (changed 2026-12-10):
 *
 * 1. **Sägen** – the two saw blades are the targets, and they do not break yet: a blade stops at `SAW_FLOOR` of its
 *    hit points, and further hits on it go to the other blade. The arms take turns throwing fans of sawdust sparks,
 *    often. The phase ends when the blades together are down to half their hit points.
 * 2. **Sägewurf** – still the blades: sawdust, and every third attack an arm hurls its blade like a boomerang along
 *    a dashed line; the flying blade can be hit (the zone flies with it) and hurts the cloud. Now the blades break.
 * 3. **Brandrodung** – both saws down: the burner on the back lights up and is the target. After a long warning it
 *    fires a steady stream of flames for a moment into a narrow cone that turns slowly over the cloud, and sets the
 *    undergrowth alight: a line of three ember sprites rises.
 *
 * The cab is never a target: an armoured roof sits on it and its armour stops shots. Every attack is announced for
 * `TELEGRAPH` s (the flame stream for `SWEEP_TELEGRAPH` s). Hit points (×10 scale) are a starting value for playtests.
 */
export const PART_HP = 4000;
export type CutterPartId = 'sawL' | 'sawR' | 'burner';
export const CUTTER_PARTS = [
  { id: 'sawL', dx: -96, y: 505, r: 27 },
  { id: 'sawR', dx: 96, y: 505, r: 27 },
  { id: 'burner', dx: 50, y: 520, r: 20 },
] as const;
export const CUTTER_HP = CUTTER_PARTS.length * PART_HP;
/** The cab: always armoured (stops shots), under its roof. */
export const CAB = { y: 568, r: 32 };
/** In phase 1 a blade keeps this share of its hit points; phase 2 begins when both together are down to `PART_HP`. */
export const SAW_FLOOR = PART_HP * 0.25;
/** Health fractions where phase 2 and phase 3 begin, for the boss bar's marks. */
export const CUTTER_MARKS = [2 / 3, 1 / 3];
/** Seconds an attack is announced before it comes. */
export const TELEGRAPH = 0.7;
/** Seconds between attacks in each phase (phase 2 with one saw left: `SAW_ALONE`). */
export const ATTACK_GAP = [0.95, 1.4, 2.1];
export const SAW_ALONE = 1.05;
/** The machine rolls this far left and right of the field's centre. */
const ROLL = [50, 60, 50];
const ROLL_SPEED = [0.5, 0.55, 0.5];

/** The thrown saw blade: out along the line for `BLADE_OUT` s (slowing down), then back to its arm. */
export const BLADE_OUT = 0.85;
export const BLADE_BACK = 0.75;
export const BLADE_RANGE = 360;
export const BLADE_R = 16;
/**
 * The flame: announced for `SWEEP_TELEGRAPH` s, then for `SWEEP_TIME` s the burner's fire fills the whole cone of
 * `SWEEP_ARC` around the cloud's direction (as it was when announced) out to `SWEEP_REACH`. The cloud in the cone is
 * struck; `SWEEP_PAD` is how far the cloud's edge may reach into the fire before it counts.
 */
export const SWEEP_TELEGRAPH = 1.4;
export const SWEEP_ARC = 0.5;
export const SWEEP_TIME = 2;
export const SWEEP_REACH = 520;
export const SWEEP_PAD = 6;

export interface CutterPart extends BossPart {
  id: CutterPartId;
  /** Offset from the machine's centre. */
  dx: number;
}

export type CutterAttack = 'dust' | 'blade' | 'sweep' | 'seed';

export interface CutterState {
  parts: CutterPart[];
  /** Seconds to the next announcement, the announced attack (and by which part, and where it goes), and a turn counter. */
  cd: number;
  tele: { attack: CutterAttack; id: CutterPartId; left: number; len: number; a?: number; x?: number; y?: number } | null;
  turn: number;
  /** The arm that threw sawdust last and the seconds since (it swings up for a moment). */
  swing: { id: CutterPartId; t: number } | null;
  /** A saw blade in flight: from where, to where, seconds since the throw. */
  blades: { id: CutterPartId; x0: number; y0: number; tx: number; ty: number; t: number }[];
  /** The flame burning now: its direction and the seconds since it flared up. */
  sweep: { a: number; t: number } | null;
  /** The phase of the last step: a new phase begins with a short breath. */
  lastPhase: number;
}

export function createCutter(): Boss {
  const parts: CutterPart[] = CUTTER_PARTS.map((p) => ({ id: p.id, dx: p.dx, x: FIELD_W / 2 + p.dx, y: p.y, r: p.r, hp: PART_HP, maxHp: PART_HP }));
  const core: BossPart = { x: FIELD_W / 2, y: CAB.y, r: CAB.r, hp: CUTTER_HP, maxHp: CUTTER_HP };
  return {
    kind: 'cutter', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    cut: { parts, cd: 1.5, tele: null, turn: 0, swing: null, blades: [], sweep: null, lastPhase: 0 },
  };
}

export const cutPart = (b: Boss, id: CutterPartId): CutterPart => b.cut!.parts.find((p) => p.id === id)!;

/** Where the burner's fire starts (its nozzle). */
export function flameAt(b: Boss): { x: number; y: number } {
  const p = cutPart(b, 'burner');
  return { x: p.x, y: p.y - 26 };
}

/** Whether a circle at (x, y) with radius `r` reaches into the burning flame cone (false while no flame burns). */
export function inFlame(b: Boss, x: number, y: number, r: number): boolean {
  const s = b.cut?.sweep;
  if (!s) return false;
  const o = flameAt(b);
  const d = Math.hypot(x - o.x, y - o.y);
  if (d > SWEEP_REACH + r) return false;
  if (d <= r) return true;
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(y - o.y, x - o.x) - s.a), Math.cos(Math.atan2(y - o.y, x - o.x) - s.a)));
  // the angle the circle itself covers seen from the nozzle widens the cone by that much
  return off <= SWEEP_ARC / 2 + Math.asin(Math.min(1, r / d));
}
const up = (b: Boss, id: CutterPartId) => cutPart(b, id).hp > 0;

/** The boss's health is the sum of its parts', for the one health bar. */
export function syncCutter(b: Boss): void {
  b.core.hp = b.cut!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

const sawHp = (b: Boss) => b.cut!.parts.reduce((sum, p) => sum + (p.id === 'burner' ? 0 : Math.max(0, p.hp)), 0);

/** 0 Sägen (the blades have more than half their hit points), 1 Sägewurf (a saw is up), 2 Brandrodung. */
export function cutterPhase(b: Boss): number {
  return sawHp(b) > PART_HP ? 0 : up(b, 'sawL') || up(b, 'sawR') ? 1 : 2;
}

/**
 * A hit on a part. In phase 1 a blade does not break: it stops at `SAW_FLOOR`, and what is left of the hit goes to the
 * other blade, so both stay targets and phase 2 comes however the blades are hit (owner 2026-12-13: hitting only one
 * arm got stuck at its floor). A hit that ends phase 1 stops at its end, with the blades together at `PART_HP`.
 */
export function hurtCutterPart(b: Boss, p: CutterPart, dmg: number): void {
  if (p.id === 'burner' || cutterPhase(b) !== 0) {
    p.hp -= dmg;
    syncCutter(b);
    return;
  }
  let left = Math.min(dmg, sawHp(b) - PART_HP);
  const other = b.cut!.parts.find((q) => q.id !== 'burner' && q !== p)!;
  for (const saw of [p, other]) {
    const take = Math.max(0, Math.min(left, saw.hp - SAW_FLOOR));
    saw.hp -= take;
    left -= take;
  }
  syncCutter(b);
}

/** Where an arm's blade sits when it is not flying (the arm's own place). */
export const armAt = (b: Boss, p: CutterPart) => ({ x: b.x + p.dx, y: CUTTER_PARTS.find((q) => q.id === p.id)!.y });

/** Targets that can be hit: the phase's target(s) only; a flying blade takes its zone along. */
export function cutterZones(b: Boss): BossZone[] {
  const ids: CutterPartId[] = cutterPhase(b) < 2 ? ['sawL', 'sawR'] : ['burner'];
  return b.cut!.parts.filter((p) => p.hp > 0 && ids.includes(p.id)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The cab's armour stops shots for the whole fight. */
export function cutterShield(b: Boss): { x: number; y: number; r: number } | null {
  return b.core.hp > 0 ? { x: b.x, y: CAB.y, r: CAB.r } : null;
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
  const saws = c.parts.filter((p) => p.id !== 'burner' && p.hp > 0);
  if (phase === 0) return { attack: 'dust', id: saws[turn % saws.length].id, left: TELEGRAPH, len: TELEGRAPH };
  if (phase === 1) {
    // the arms take turns, every third attack is a thrown blade (an arm whose blade is still out throws sawdust)
    const saw = saws[turn % saws.length];
    const flying = c.blades.some((bl) => bl.id === saw.id);
    if (turn % 3 === 2 && !flying) {
      const at = armAt(b, saw);
      const a = aim(w, at.x, at.y);
      const d = Math.min(BLADE_RANGE, Math.hypot(w.player.x - at.x, w.player.y - at.y) + 30);
      return { attack: 'blade', id: saw.id, left: TELEGRAPH, len: TELEGRAPH, a, x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d };
    }
    return { attack: 'dust', id: saw.id, left: TELEGRAPH, len: TELEGRAPH };
  }
  const burner = cutPart(b, 'burner');
  return turn % 2 === 0
    ? { attack: 'sweep', id: 'burner', left: SWEEP_TELEGRAPH, len: SWEEP_TELEGRAPH, a: aim(w, burner.x, burner.y - 26) }
    : { attack: 'seed', id: 'burner', left: TELEGRAPH, len: TELEGRAPH, x: clampX(b.x + (w.rand() - 0.5) * 160, 70) };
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
    // the fire fills the announced cone at once and stays there
    c.sweep = { a: t.a!, t: 0 };
  } else {
    for (let i = -1; i <= 1; i++) addEnemy(w, makeEnemy('emberSprite', t.x! + i * 50, FIELD_H + 17));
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

  // the flame burns for SWEEP_TIME s (and goes out with the burner)
  if (c.sweep) {
    c.sweep.t += dt;
    if (c.sweep.t > SWEEP_TIME || !up(b, 'burner')) c.sweep = null;
  }

  if (c.tele) {
    c.tele.left -= dt;
    if (c.tele.left > 0) return;
    const t = c.tele;
    c.tele = null;
    strike(w, b, t);
    const saws = c.parts.filter((p) => p.id !== 'burner' && p.hp > 0).length;
    c.cd = phase === 1 && saws === 1 ? SAW_ALONE : ATTACK_GAP[phase];
    if (t.attack === 'sweep') c.cd += SWEEP_TIME;
    return;
  }
  c.cd -= dt;
  if (c.cd > 0) return;
  c.tele = announce(w, b);
}

/**
 * Test aid and boss test (`?bossHp=`): the remaining share of the hit points sits in the parts that fall
 * last, so a share of 0.3 starts in phase 3 with the burner hurt.
 */
export function setCutterHealth(b: Boss, share: number): void {
  let left = CUTTER_HP * share;
  for (const p of [...b.cut!.parts].reverse()) {
    p.hp = Math.min(p.maxHp, left);
    left -= p.hp;
  }
  syncCutter(b);
}
