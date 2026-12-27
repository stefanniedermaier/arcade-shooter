import { shotRadius, type EnemyKind, type MidBossKind } from './enemies';
import { makeEnemy } from './spawn';
import type { MidExtra } from './midbosses3';
import type { Enemy, World } from './sim';

/** What the mid-bosses (midboss.ts, midbosses2.ts; plan 12) share: their state, their announced lines, shots and parts. */
export type MidKind = MidBossKind;

/** A line or band that is announced (`tele` s, drawn faint and dashed) and then hurts (`live` s). */
export interface MidFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Half width of the hurting line. */
  w: number;
  tele: number;
  live: number;
  /** How it is drawn: a laser, a fishing line, a lane something will race up, a wall's warning, a dust ring (x0/y0, radius w),
   * a column of fire, a blast (x0/y0, radius w). */
  look: 'laser' | 'line' | 'lane' | 'wall' | 'ring' | 'fire' | 'blast' | 'oil';
  /** Lanes and rings only announce: they never hurt themselves. */
  harmless?: boolean;
  /** Live, it slows the cloud for a while instead of hurting it (the pitch spider's sticky thread). */
  stick?: boolean;
  /** Snow comes down this lane once its warning is over (the grumble horn's avalanche). */
  snow?: boolean;
  /** One of the laser rig's turning beams: replaced every step. */
  sweep?: boolean;
}

/** What a running mid-boss keeps besides its enemy: phase, clock and the state of its attacks. */
export interface MidState {
  kind: MidKind;
  e: Enemy;
  maxHp: number;
  phase: 1 | 2;
  /** Seconds since it arrived (its own clock; faster on "Schwer"). */
  t: number;
  /** Seconds left of its name banner, and of the flash when the second phase starts. */
  intro: number;
  flash: number;
  /** Cooldowns of its attacks. */
  cd: number[];
  /** City: the bus's way, for the cars to follow; the honk running down the line. */
  trail: { t: number; x: number; y: number }[];
  honk: number;
  honkCd: number;
  /** Parts it carries (cars, buoys) in their order. */
  parts: Enemy[];
  /** A move in progress: the queen's dive, the drill's dig, a burst. */
  mode: string;
  modeT: number;
  tx: number;
  ty: number;
  burst: number;
  burstCd: number;
  angle: number;
  spin: number;
  /** Mine: hidden underground (not in the enemy list). */
  under: boolean;
  /** Seconds since its second phase began, and the count of its moves (jumps, colours, arms). */
  count: number;
  /** Mountains: which way the snowball rolls. */
  vx: number;
  vy: number;
  /** Forest: the stump the fox sits in or jumps to, the one it came from, and the phantoms' ways. */
  slot: number;
  from: number;
  ghosts: { from: number; to: number }[];
  /** Ocean: the kraken's arms and ink blots. */
  arms: KrakenArm[];
  blots: InkBlot[];
  /** Mine: the fuses burning now. */
  fuses: Fuse[];
  /** Night: stars lit by dark gondolas, and the seconds until the wheel turns the other way. */
  stars: number;
  flip: number;
  /** What only the third mid-bosses keep (midbosses3.ts), and seconds the cloud is slowed by a sticky thread. */
  x: MidExtra;
  stuck: number;
}

/** An arm of the kraken: from which side, its height, how far it is in (0 to 1), hits left and its links. */
export interface KrakenArm { side: -1 | 1; y: number; state: 'warn' | 'in' | 'hold' | 'out'; t: number; k: number; taps: { taps?: number; tapAt?: number }; links: Enemy[] }
/** An ink blot: enemy shots inside show only as outlines; `life` (1 to 0) fades it, faster while the cloud rains on it. */
export interface InkBlot { x: number; y: number; r: number; life: number }
/** A fuse: its points, the charges at some of them (point index), the spark, how far it burnt (units) and whether it runs back. */
export interface Fuse { pts: { x: number; y: number; s: number }[]; charges: { x: number; y: number; s: number; gone: boolean }[]; spark: Enemy; at: number; laid: number; back: boolean }

export const rnd = (w: World) => w.rand();
export const aimAt = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);

/** One enemy shot of a mid-boss (Heat Storm makes it faster), with extras such as gravity or a wave. */
export function shot(w: World, e: Enemy, x: number, y: number, a: number, speed: number, extra: Partial<World['enemyShots'][number]> = {}): void {
  const v = speed * w.stats.enemyShotSpeed;
  w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: shotRadius(w.campaign), from: e.kind, ...extra });
}
export function ring(w: World, e: Enemy, x: number, y: number, n: number, speed: number, off = 0, extra: Partial<World['enemyShots'][number]> = {}): void {
  for (let i = 0; i < n; i++) shot(w, e, x, y, off + (i * Math.PI * 2) / n, speed, extra);
}

/** A part or minion of a mid-boss: tuned to the section like a scripted enemy, but never placed by the crowd rules. */
export function part(w: World, kind: EnemyKind, x: number, y: number): Enemy {
  const p = makeEnemy(kind, x, y);
  p.hp = Math.max(10, Math.round((p.hp * w.tune.hp) / 10) * 10);
  p.part = true;
  return p;
}
export function minion(w: World, kind: EnemyKind, x: number, y: number): Enemy {
  const p = makeEnemy(kind, x, y);
  p.hp = Math.max(10, Math.round((p.hp * w.tune.hp) / 10) * 10);
  w.enemies.push(p);
  return p;
}

/** A line from (x, y) in direction `a` to the edge of the field (long enough to leave it). */
export function toEdge(x: number, y: number, a: number): { x1: number; y1: number } {
  return { x1: x + Math.cos(a) * 900, y1: y + Math.sin(a) * 900 };
}

/** Rises from below the field to `y`; returns whether it has arrived. */
export function rise(m: MidState, y: number, d: number, speed = 90): boolean {
  if (m.e.y <= y) return true;
  m.e.y = Math.max(y, m.e.y - speed * d);
  return m.e.y <= y;
}

/** Counts a hit on a target that wants a number of hits, whatever the weapon: at most one per `gap` seconds. */
export function tap(w: World, t: { taps?: number; tapAt?: number }, gap: number): boolean {
  if (t.tapAt !== undefined && w.time - t.tapAt < gap) return false;
  t.tapAt = w.time;
  t.taps = (t.taps ?? 0) - 1;
  return true;
}
/** A share of the mid-boss's full hit points is lost at once (its own trap); sim.ts counts the kill if it falls by it. */
export function wound(m: MidState, share: number): void {
  m.e.hp -= Math.round(m.maxHp * share);
}

export type Step = (w: World, m: MidState, d: number) => void;

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const place = (e: Enemy, x: number, y: number) => {
  e.x = e.baseX = x;
  e.y = y;
};
/** A shot at the cloud, `n` of them over `arc`. */
export function fan(w: World, e: Enemy, x: number, y: number, n: number, arc: number, speed: number, a = aimAt(w, x, y)): void {
  for (let i = 0; i < n; i++) shot(w, e, x, y, a + (n > 1 ? i / (n - 1) - 0.5 : 0) * arc, speed);
}
/** A part that is never destroyed: it counts hits or passes damage on (`midHurt`). */
export function prop(w: World, kind: Parameters<typeof part>[1], x: number, y: number): Enemy {
  const p = part(w, kind, x, y);
  p.hp = 1e6;
  return p;
}
export const leave = (w: World, e: Enemy) => {
  w.enemies = w.enemies.filter((o) => o !== e);
};
