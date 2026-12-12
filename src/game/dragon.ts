import { ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { shoot } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, Enemy, World } from './sim';

/**
 * The Smoke Dragon (plan 05 §7, three phases of its own after the owner's draft of 2026-12-12): a dragon of soot smoke on
 * the summit ridge, half in the control zone. Its smoke is no target; its ember hearths are, and they fall in a fixed order.
 * - Phase 1, wing beat: the two wing hearths. Between beats a smoke coat lies over them (half damage); the beat blows it
 *   off for 2 s, but its gust pushes the cloud and its drops sideways.
 * - Phase 2, tail slam: the tail hearth. Every third slam sweeps a fan of spikes over the slope; soot snowballs washed
 *   white by the drops roll back into the tail (8 % and 1.5 s without slamming).
 * - Phase 3, the throat: the veil is gone. Every 7 s the dragon breathes in for 1.5 s: the throat takes double damage,
 *   but smoke and soot flakes are drawn into the maw and every flake it swallows heals it. Then it breathes out a fan of
 *   smoke with a gap where the cloud was.
 * Each zone keeps its own projectile shape (smoke ball, gust, spike). As with the Clear-Cutter, the plan's 40 hits per
 * zone were a placeholder; the scale here is 4000 (×10) per zone, the wings 2000 + 2000, to be settled in playtests.
 */
export const HEAD_HP = 4000;
export const WING_HP = 2000;
export const TAIL_HP = 4000;
export const DRAGON_HP = HEAD_HP + 2 * WING_HP + TAIL_HP;
/** Health fractions where phase 2 and phase 3 start, for the boss bar's marks. */
export const DRAGON_MARKS = [(TAIL_HP + HEAD_HP) / DRAGON_HP, HEAD_HP / DRAGON_HP];

/** The sprites are drawn in sketch coordinates (400 × 300); the dragon is placed at this scale and offset in the field. */
export const DRAGON_SCALE = 0.9;
export const DRAGON_Y = 370;
const fx = (sx: number) => sx * DRAGON_SCALE;
const fy = (sy: number) => DRAGON_Y + sy * DRAGON_SCALE;

export type ZoneId = 'head' | 'wingN' | 'wingF' | 'tail';
export type Attack = 'maw' | 'wings' | 'tail';

export interface DragonPart extends BossPart {
  id: ZoneId;
  /** Rest position (without the hop). */
  bx: number;
  by: number;
}

export interface DragonState {
  parts: DragonPart[];
  /** Seconds until the next attack is announced, the announced attack(s) and the seconds left before they fire. */
  cd: number;
  tele: { attacks: Attack[]; left: number } | null;
  /** Attacks announced so far. */
  turn: number;
  /** Seconds since the last wing beat started its downstroke (the hop), and since the maw last fired (the swing); Infinity = none. */
  hop: number;
  swing: number;
  /** Centres of the two gaps of the last curtain. */
  gaps: [number, number];
  /** Phase 1: seconds the smoke coat stays blown off; the gust of the last beat and the side the next one blows to. */
  open: number;
  wind: { t: number; dir: number } | null;
  windDir: number;
  /** Phase 2: tail attacks so far, the sweep in progress, the snowballs the tail threw, the washed ones rolling back, the stun. */
  tailTurn: number;
  sweep: { t: number; i: number } | null;
  balls: Enemy[];
  rollers: { x: number; y: number }[];
  tailStun: number;
  /** Phase 3: seconds to the next breath, seconds of breathing in left (0 = none), where the cloud was, flakes from the wings. */
  breathCd: number;
  inhale: number;
  breathAim: number;
  flakeCd: number;
}

/** Seconds between an announcement and the attack, between attacks per phase, and the length of the hop. */
export const TELEGRAPH = 0.8;
export const ATTACK_GAP = [1.7, 3, 1.6];
export const HOP_TIME = 0.7;
export const HOP_HEIGHT = 40;
/** Speeds of the three shapes relative to an ember shot (100): smoke balls 0.6, gusts 1.3, spikes 1.5. */
export const SMOKE_SPEED = 60;
export const GUST_SPEED = 130;
export const SPIKE_SPEED = 150;
/** The curtain: width of each gap (at least 2.5 cloud widths), spacing of the balls, rising speed. */
export const GAP_W = 76;
const CURTAIN_STEP = 22;
const CURTAIN_SPEED = 50;
/** Phase 1: the smoke coat's share of damage, how long a beat blows it off, the gust's time and sideways speed. */
export const COAT = 0.5;
export const OPEN_TIME = 2;
export const WIND_TIME = 1;
export const WIND_SPEED = 60;
/** Phase 2: every SWEEP_EVERY-th tail attack sweeps SWEEP_SPIKES spikes over SWEEP_ARC from left to right in SWEEP_TIME s. */
export const SWEEP_EVERY = 3;
export const SWEEP_SPIKES = 9;
export const SWEEP_ARC = (100 * Math.PI) / 180;
export const SWEEP_TIME = 1.2;
/** Phase 2: the tail's snowballs take 6 drops; washed white one rolls back at ROLL_SPEED and costs the tail ROLL_HIT of its hit points. */
export const BALL_HP = 60;
export const ROLL_SPEED = 150;
export const ROLL_HIT = 0.08;
export const TAIL_STUN = 1.5;
/** Phase 3: a breath every BREATH_GAP s, breathing in for INHALE s with double damage, pulling at INHALE_PULL; a swallowed flake heals SOOT_HEAL. */
export const BREATH_GAP = 7;
export const INHALE = 1.5;
export const INHALE_DAMAGE = 2;
export const INHALE_PULL = 50;
export const SOOT_HEAL = 0.03;
/** Phase 3: the breath out, BREATH_SHOTS smoke balls over 120° with a gap of BREATH_HOLE around where the cloud was; soot flakes every FLAKE_GAP s. */
export const BREATH_SHOTS = 9;
export const BREATH_HOLE = (34 * Math.PI) / 180;
export const FLAKE_GAP = 3;

/** Hearths and where the shots leave, in field coordinates. */
const HEARTH: Record<ZoneId, { x: number; y: number; r: number }> = {
  head: { x: fx(114), y: fy(104), r: 17 },
  wingN: { x: fx(222), y: fy(64), r: 16 },
  wingF: { x: fx(254), y: fy(70), r: 16 },
  tail: { x: fx(372), y: fy(216), r: 16 },
};
const MOUTH = { dx: fx(58) - HEARTH.head.x, dy: fy(98) - HEARTH.head.y };
const WING_TIPS = [{ x: fx(340), y: fy(86) }, { x: fx(364), y: fy(96) }];
const SPADE = { dx: fx(372) - HEARTH.tail.x, dy: fy(190) - HEARTH.tail.y };

export function createDragon(): Boss {
  const hp: Record<ZoneId, number> = { head: HEAD_HP, wingN: WING_HP, wingF: WING_HP, tail: TAIL_HP };
  const parts: DragonPart[] = (Object.keys(HEARTH) as ZoneId[]).map((id) => ({ id, bx: HEARTH[id].x, by: HEARTH[id].y, x: HEARTH[id].x, y: HEARTH[id].y, r: HEARTH[id].r, hp: hp[id], maxHp: hp[id] }));
  const core: BossPart = { x: FIELD_W / 2, y: HEARTH.head.y, r: 20, hp: DRAGON_HP, maxHp: DRAGON_HP };
  return {
    kind: 'dragon', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    drg: {
      parts, cd: 1.5, tele: null, turn: 0, hop: Infinity, swing: Infinity, gaps: [100, 260],
      open: 0, wind: null, windDir: -1, tailTurn: 0, sweep: null, balls: [], rollers: [], tailStun: 0, breathCd: 3, inhale: 0, breathAim: -Math.PI / 2, flakeCd: 1,
    },
  };
}

export const dragonPart = (b: Boss, id: ZoneId): DragonPart => b.drg!.parts.find((p) => p.id === id)!;
export const wingsDown = (b: Boss) => dragonPart(b, 'wingN').hp <= 0 && dragonPart(b, 'wingF').hp <= 0;
export const tailDown = (b: Boss) => dragonPart(b, 'tail').hp <= 0;
/** The zones fall in a fixed order: 0 while a wing burns, 1 while the tail does, 2 for the throat. */
export const dragonPhase = (b: Boss) => (!wingsDown(b) ? 0 : !tailDown(b) ? 1 : 2);
/** The head can only be hurt once wings and tail are both out. */
export const headLocked = (b: Boss) => dragonPhase(b) < 2;
/** Zones of the body that are down so far, 0 to 2 (the same as the phase). */
export const zonesDown = (b: Boss) => dragonPhase(b);
/** Phase 1: the smoke coat lies over the wing hearths (half damage) except for a while after each beat. */
export const coated = (b: Boss) => dragonPhase(b) === 0 && b.drg!.open <= 0;
/** Where the maw is right now (the smoke leaves and the breath pulls to here). */
export function mawAt(b: Boss): { x: number; y: number } {
  const head = dragonPart(b, 'head');
  return { x: head.x + MOUTH.dx, y: head.y + MOUTH.dy };
}

/** The boss's health is the sum of its hearths', for the one health bar. */
export function syncDragon(b: Boss): void {
  b.core.hp = b.drg!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** How far the whole dragon is lifted off the ridge by the wing beat right now (0 to HOP_HEIGHT). */
export function hopLift(b: Boss): number {
  const h = b.drg!.hop;
  return h < HOP_TIME ? HOP_HEIGHT * Math.sin((Math.PI * h) / HOP_TIME) : 0;
}

/** Targets that can be hit: the hearths of the phase (the wings, then the tail, then the throat). */
export function dragonZones(b: Boss): BossZone[] {
  const ph = dragonPhase(b);
  return b.drg!.parts.filter((p) => p.hp > 0 && (ph === 0 ? p.id === 'wingN' || p.id === 'wingF' : ph === 1 ? p.id === 'tail' : p.id === 'head')).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** Damage to a hearth: half through the smoke coat over the wings, double on the throat while it breathes in. */
export function dragonDamage(b: Boss, part: BossPart, dmg: number): number {
  const id = (part as DragonPart).id;
  if ((id === 'wingN' || id === 'wingF') && coated(b)) return dmg * COAT;
  if (id === 'head' && b.drg!.inhale > 0) return dmg * INHALE_DAMAGE;
  return dmg;
}

/** The smoke veil in front of the throat hearth: it stops shots without damage while wings or tail are still up. */
export function dragonVeil(b: Boss): { x: number; y: number; r: number } | null {
  const head = dragonPart(b, 'head');
  return head.hp > 0 && headLocked(b) ? { x: head.x, y: head.y, r: head.r + 1 } : null;
}

/** Test aid (`?bossHp=`): start at a share of the hit points; the throat keeps its share last, the wings lose theirs first. */
export function setDragonHealth(b: Boss, share: number): void {
  let left = DRAGON_HP * share;
  for (const id of ['head', 'tail', 'wingF', 'wingN'] as const) {
    const p = dragonPart(b, id);
    p.hp = Math.min(p.maxHp, left);
    left -= p.hp;
  }
  syncDragon(b);
}

function emit(w: World, x: number, y: number, a: number, speed: number, shape: 'smoke' | 'gust' | 'spike', r: number, wave?: boolean): void {
  const v = speed * w.stats.enemyShotSpeed;
  w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: r * ENEMY_SHOT_SCALE, shape, wave: wave ? { t: 0, amp: 70, freq: 4 } : undefined });
}

const aim = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);

/** A fan of `count` smoke balls from the maw, aimed at the cloud. */
function smokeFan(w: World, b: Boss, count: number): void {
  const head = dragonPart(b, 'head');
  const x = head.x + MOUTH.dx;
  const y = head.y + MOUTH.dy;
  const base = aim(w, x, y);
  for (let i = 0; i < count; i++) emit(w, x, y, base + (count > 1 ? (i / (count - 1) - 0.5) * 0.9 : 0), SMOKE_SPEED, 'smoke', 8);
}

/** The Föhnvorhang: a slow rising curtain of smoke balls across the field with two moving gaps. */
function curtain(w: World, b: Boss): void {
  const d = b.drg!;
  // each gap wanders sideways by up to 50 units per curtain, the left one on the left half, the right one on the right;
  // both gaps stay clear of the field's edges and keep a wall of smoke between them, so there are always two
  const left = Math.min(150, Math.max(70, d.gaps[0] + (w.rand() - 0.5) * 100));
  d.gaps = [left, Math.min(290, Math.max(210, left + GAP_W + 30, d.gaps[1] + (w.rand() - 0.5) * 100))];
  const v = CURTAIN_SPEED * w.stats.enemyShotSpeed;
  for (let x = 10; x <= FIELD_W - 10; x += CURTAIN_STEP) {
    if (d.gaps.some((g) => Math.abs(x - g) < GAP_W / 2)) continue;
    w.enemyShots.push({ x, y: FIELD_H - 20, vx: 0, vy: -v, r: 8 * ENEMY_SHOT_SCALE, shape: 'smoke' });
  }
}

/** The wing beat: the dragon hops, each wing tip lets a gust fly in a sideways wave, a V of black snow is shaken off. */
function wingBeat(w: World, b: Boss): void {
  const d = b.drg!;
  d.hop = 0;
  d.open = OPEN_TIME;
  d.wind = { t: WIND_TIME, dir: d.windDir };
  d.windDir *= -1;
  for (const tip of WING_TIPS) emit(w, tip.x, tip.y - HOP_HEIGHT, aim(w, tip.x, tip.y), GUST_SPEED, 'gust', 8, true);
  const tip = WING_TIPS[0];
  for (let i = -1; i <= 1; i++) addEnemy(w, makeEnemy('blackSnow', tip.x - 40 + i * 26, tip.y + Math.abs(i) * 16));
}

/** The tail: aimed burst of 3 spikes from the spade, then it slams the ridge and two soot snowballs roll up. */
function tailSlam(w: World, b: Boss): void {
  const tail = dragonPart(b, 'tail');
  const x = tail.x + SPADE.dx;
  const y = tail.y + SPADE.dy;
  const base = aim(w, x, y);
  for (let i = -1; i <= 1; i++) emit(w, x, y, base + i * 0.16, SPIKE_SPEED, 'spike', 4.5);
  for (let i = 0; i < 2; i++) {
    const e = makeEnemy('snowball', 250 + w.rand() * 80 + i * 10, FIELD_H + 19);
    e.hp = BALL_HP;
    addEnemy(w, e);
    b.drg!.balls.push(e);
  }
}

/** One spike of the tail's sweep: the i-th of SWEEP_SPIKES, from the left end of the arc to the right. */
function sweepSpike(w: World, b: Boss, i: number): void {
  const tail = dragonPart(b, 'tail');
  const a = -Math.PI / 2 - SWEEP_ARC * 0.8 + (i / (SWEEP_SPIKES - 1)) * SWEEP_ARC;
  emit(w, tail.x + SPADE.dx, tail.y + SPADE.dy, a, SPIKE_SPEED, 'spike', 4.5);
}

/** The breath out: a fan of smoke over 120° from the maw, with a gap where the cloud was when it breathed in. */
function breathOut(w: World, b: Boss): void {
  const m = mawAt(b);
  const d = b.drg!;
  // the fan is centred on where the cloud was; its shots are spread over the 120° on both sides of the gap
  const edge = Math.PI / 3;
  const inner = BREATH_HOLE / 2;
  const left = Math.floor(BREATH_SHOTS / 2);
  const right = BREATH_SHOTS - left;
  const offs = [
    ...Array.from({ length: left }, (_, i) => -edge + (i / Math.max(1, left - 1)) * (edge - inner)),
    ...Array.from({ length: right }, (_, i) => inner + (i / Math.max(1, right - 1)) * (edge - inner)),
  ];
  for (const o of offs) if (Math.sin(d.breathAim + o) < 0.3) emit(w, m.x, m.y, d.breathAim + o, SMOKE_SPEED, 'smoke', 8);
}

function fire(w: World, b: Boss, attacks: Attack[]): void {
  const d = b.drg!;
  const phase = dragonPhase(b);
  for (const a of attacks) {
    if (a === 'maw') {
      d.swing = 0;
      // the curtain comes with the second phase (alternating with the fan in the last one)
      const useCurtain = phase === 1 || (phase === 2 && d.turn % 2 === 0);
      if (useCurtain) curtain(w, b);
      else smokeFan(w, b, phase === 0 ? 5 : 3);
      // the burnt-out hearths spit single sparks in the last phase
      if (phase === 2) for (const p of d.parts) if (p.hp <= 0 && p.id !== 'head' && p.id !== 'wingF') shoot(w, p.x, p.y, aim(w, p.x, p.y), 90);
    } else if (a === 'wings') wingBeat(w, b);
    else {
      tailSlam(w, b);
      d.tailTurn++;
      if (d.tailTurn % SWEEP_EVERY === 0) d.sweep = { t: 0, i: 0 };
    }
  }
}

/** Which attack(s) come next: maw and wings in turn; then the maw and the tail together; in the end the maw alone. */
function nextAttacks(b: Boss): Attack[] {
  const d = b.drg!;
  const phase = dragonPhase(b);
  if (phase === 0) return [(['maw', 'wings'] as Attack[])[d.turn % 2]];
  if (phase === 1) return d.tailStun > 0 ? ['maw'] : ['maw', 'tail'];
  return ['maw'];
}

/** Whether the tail attack being announced is a sweep (for the dashed arc). */
export const sweepAnnounced = (b: Boss) => !!b.drg!.tele?.attacks.includes('tail') && (b.drg!.tailTurn + 1) % SWEEP_EVERY === 0;

/** Phase 1: the gust of a beat pushes the cloud and its drops sideways. */
function blow(w: World, b: Boss, dt: number): void {
  const d = b.drg!;
  if (!d.wind) return;
  d.wind.t -= dt;
  const dx = d.wind.dir * WIND_SPEED * dt;
  w.player.x = Math.min(FIELD_W - w.player.r, Math.max(w.player.r, w.player.x + dx));
  for (const s of w.shots) s.x += dx;
  if (d.wind.t <= 0) d.wind = null;
}

/** Phase 2: snowballs washed white roll back down into the tail. */
function roll(w: World, b: Boss, dt: number): void {
  const d = b.drg!;
  const tail = dragonPart(b, 'tail');
  for (const e of d.balls) if (e.hp <= 0 && e.end === 'kill' && tail.hp > 0) d.rollers.push({ x: e.x, y: e.y });
  d.balls = d.balls.filter((e) => e.hp > 0 && w.enemies.includes(e));
  for (const r of d.rollers) {
    const dx = tail.x - r.x;
    const dy = tail.y - r.y;
    const dist = Math.hypot(dx, dy);
    const step = ROLL_SPEED * dt;
    if (dist <= step + tail.r || tail.hp <= 0) {
      r.x = NaN;
      if (tail.hp <= 0) continue;
      tail.hp = Math.max(0, tail.hp - tail.maxHp * ROLL_HIT);
      d.tailStun = TAIL_STUN;
      syncDragon(b);
      w.hitFx.push({ kind: 'zone', x: tail.x, y: tail.y, r: tail.r, life: 0.3 });
    } else {
      r.x += (dx / dist) * step;
      r.y += (dy / dist) * step;
    }
  }
  d.rollers = d.rollers.filter((r) => !Number.isNaN(r.x));
}

/** Phase 3 while it breathes in: smoke and soot flakes are drawn into the maw; a swallowed flake heals the throat. */
function breatheIn(w: World, b: Boss, dt: number): void {
  const m = mawAt(b);
  const head = dragonPart(b, 'head');
  const pull = (o: { x: number; y: number }) => {
    const dx = m.x - o.x;
    const dy = m.y - o.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = Math.min(dist, INHALE_PULL * dt);
    o.x += (dx / dist) * step;
    o.y += (dy / dist) * step;
    return dist - step < 16;
  };
  for (const s of w.enemyShots) if (s.r > 0 && pull(s)) s.r = 0;
  for (const e of w.enemies) {
    if (e.kind !== 'blackSnow' || e.hp <= 0) continue;
    if (pull(e)) {
      e.hp = 0;
      head.hp = Math.min(head.maxHp, head.hp + head.maxHp * SOOT_HEAL);
      syncDragon(b);
    }
  }
}

export function stepDragon(w: World, b: Boss, dt: number): void {
  const d = b.drg!;
  syncDragon(b);
  const phase = dragonPhase(b);
  b.phase = phase;
  b.x = FIELD_W / 2;
  d.hop += dt;
  d.swing += dt;
  d.open = Math.max(0, d.open - dt);
  d.tailStun = Math.max(0, d.tailStun - dt);
  const lift = hopLift(b);
  for (const p of d.parts) {
    p.x = p.bx;
    p.y = p.by - lift;
  }
  blow(w, b, dt);
  roll(w, b, dt);
  // the tail's sweep: one spike after another along the arc
  if (d.sweep) {
    d.sweep.t += dt;
    while (d.sweep && d.sweep.i < SWEEP_SPIKES && d.sweep.t >= (d.sweep.i / (SWEEP_SPIKES - 1)) * SWEEP_TIME) sweepSpike(w, b, d.sweep.i++);
    if (d.sweep.i >= SWEEP_SPIKES || tailDown(b)) d.sweep = null;
  }
  if (phase === 2) {
    // soot flakes drift off the torn wings
    d.flakeCd -= dt;
    if (d.flakeCd <= 0) {
      d.flakeCd = FLAKE_GAP;
      const wing = dragonPart(b, w.rand() < 0.5 ? 'wingN' : 'wingF');
      addEnemy(w, makeEnemy('blackSnow', wing.x + (w.rand() - 0.5) * 40, wing.y));
    }
    // the breath: in for 1.5 s (no other attack), then out
    if (d.inhale > 0) {
      d.inhale -= dt;
      breatheIn(w, b, dt);
      if (d.inhale <= 0) {
        d.inhale = 0;
        breathOut(w, b);
        d.swing = 0;
        d.breathCd = BREATH_GAP;
        d.cd = ATTACK_GAP[2];
      }
      return;
    }
    d.breathCd -= dt;
    if (d.breathCd <= 0 && !d.tele) {
      d.inhale = INHALE;
      const m = mawAt(b);
      d.breathAim = Math.atan2(w.player.y - m.y, w.player.x - m.x);
      return;
    }
  }
  if (d.tele) {
    d.tele.left -= dt;
    if (d.tele.left <= 0) {
      const attacks = d.tele.attacks.filter((a) => a !== 'wings' || !wingsDown(b)).filter((a) => a !== 'tail' || (!tailDown(b) && d.tailStun <= 0));
      d.tele = null;
      fire(w, b, attacks);
      d.cd = ATTACK_GAP[b.phase];
    }
    return;
  }
  d.cd -= dt;
  if (d.cd <= 0) {
    d.tele = { attacks: nextAttacks(b), left: TELEGRAPH };
    d.turn++;
  }
}
