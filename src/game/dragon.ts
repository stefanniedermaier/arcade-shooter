import { ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { shoot } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Smoke Dragon (plan 05 §7): a dragon of soot smoke on the summit ridge, half in the control zone.
 * Its smoke is no target; four ember hearths are: the throat (head), one at each wing root (one zone,
 * 20 + 20 hits in the plan) and one at the tail's spade. The head comes last: its hearth sits behind a
 * smoke veil that stops every shot until wings and tail are both out. Each zone has its own projectile
 * shape (smoke ball, gust, spike). As with the Clear-Cutter, the plan's 40 hits per zone were a
 * placeholder; the scale here is 4000 (×10) per zone, the wings 2000 + 2000, to be settled in playtests.
 */
export const HEAD_HP = 4000;
export const WING_HP = 2000;
export const TAIL_HP = 4000;
export const DRAGON_HP = HEAD_HP + 2 * WING_HP + TAIL_HP;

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
}

/** Seconds between an announcement and the attack, between attacks per phase, and the length of the hop. */
export const TELEGRAPH = 0.8;
export const ATTACK_GAP = [2.4, 3, 1.6];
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
    drg: { parts, cd: 1.5, tele: null, turn: 0, hop: Infinity, swing: Infinity, gaps: [100, 260] },
  };
}

export const dragonPart = (b: Boss, id: ZoneId): DragonPart => b.drg!.parts.find((p) => p.id === id)!;
export const wingsDown = (b: Boss) => dragonPart(b, 'wingN').hp <= 0 && dragonPart(b, 'wingF').hp <= 0;
export const tailDown = (b: Boss) => dragonPart(b, 'tail').hp <= 0;
/** The head can only be hurt once wings and tail are both out. */
export const headLocked = (b: Boss) => !(wingsDown(b) && tailDown(b));
/** Zones of the body that are down so far (the wings count as one), 0 to 2. */
export const zonesDown = (b: Boss) => (wingsDown(b) ? 1 : 0) + (tailDown(b) ? 1 : 0);

/** The boss's health is the sum of its hearths', for the one health bar. */
export function syncDragon(b: Boss): void {
  b.core.hp = b.drg!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** How far the whole dragon is lifted off the ridge by the wing beat right now (0 to HOP_HEIGHT). */
export function hopLift(b: Boss): number {
  const h = b.drg!.hop;
  return h < HOP_TIME ? HOP_HEIGHT * Math.sin((Math.PI * h) / HOP_TIME) : 0;
}

/** Targets that can be hit: every hearth that is still burning, the head's only when it is open. */
export function dragonZones(b: Boss): BossZone[] {
  const locked = headLocked(b);
  return b.drg!.parts.filter((p) => p.hp > 0 && (p.id !== 'head' || !locked)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The smoke veil in front of the throat hearth: it stops shots without damage while wings or tail are still up. */
export function dragonVeil(b: Boss): { x: number; y: number; r: number } | null {
  const head = dragonPart(b, 'head');
  return head.hp > 0 && headLocked(b) ? { x: head.x, y: head.y, r: head.r + 1 } : null;
}

/** Test aid and boss test: every hearth at the same share of its hit points. */
export function setDragonHealth(b: Boss, share: number): void {
  for (const p of b.drg!.parts) p.hp = p.maxHp * share;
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
  for (let i = 0; i < 2; i++) addEnemy(w, makeEnemy('snowball', 250 + w.rand() * 80 + i * 10, FIELD_H + 19));
}

function fire(w: World, b: Boss, attacks: Attack[]): void {
  const d = b.drg!;
  const phase = zonesDown(b);
  for (const a of attacks) {
    if (a === 'maw') {
      d.swing = 0;
      // the curtain comes with the second phase (alternating with the fan in the last one); the fan is smaller when it comes in a pair
      const useCurtain = phase === 1 || (phase === 2 && d.turn % 2 === 0);
      if (useCurtain) curtain(w, b);
      else smokeFan(w, b, phase === 0 ? 5 : 3);
      // the burnt-out hearths spit single sparks in the last phase
      if (phase === 2) for (const p of d.parts) if (p.hp <= 0 && p.id !== 'head' && p.id !== 'wingF') shoot(w, p.x, p.y, aim(w, p.x, p.y), 90);
    } else if (a === 'wings') wingBeat(w, b);
    else tailSlam(w, b);
  }
}

/** Which attack(s) come next: maw, wings, tail in turn; once one body zone is out, the maw and the other one together; in the end the maw alone. */
function nextAttacks(b: Boss): Attack[] {
  const d = b.drg!;
  const phase = zonesDown(b);
  if (phase === 0) return [(['maw', 'wings', 'tail'] as Attack[])[d.turn % 3]];
  if (phase === 1) return ['maw', wingsDown(b) ? 'tail' : 'wings'];
  return ['maw'];
}

/**
 * Phase 1: maw → wings → tail attack in turn, one at a time (the throat is veiled). Phase 2 (wings or
 * tail out): the remaining body zone and the maw attack as a pair; the maw blows curtains. Phase 3
 * (both out): the veil is gone, the maw alone attacks faster, fan and curtain in turn.
 */
export function stepDragon(w: World, b: Boss, dt: number): void {
  const d = b.drg!;
  syncDragon(b);
  b.phase = zonesDown(b);
  b.x = FIELD_W / 2;
  d.hop += dt;
  d.swing += dt;
  const lift = hopLift(b);
  for (const p of d.parts) {
    p.x = p.bx;
    p.y = p.by - lift;
  }
  if (d.tele) {
    d.tele.left -= dt;
    if (d.tele.left <= 0) {
      const attacks = d.tele.attacks.filter((a) => a !== 'wings' || !wingsDown(b)).filter((a) => a !== 'tail' || !tailDown(b));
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
