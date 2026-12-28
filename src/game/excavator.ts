import { ENEMY_SHOT_SCALE } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import { shoot } from './shots';
import { makeEnemy, nearCloud } from './spawn';
import { zoneChain } from './zones';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Bucket-Wheel Excavator (plan 07 §7): a machine in the pit, wider than the field, half in the control
 * zone. Three zones with their own hit points: the bucket wheel (left), the discharge boom (right) and the
 * cab above them. Wheel and boom fall in either order; the cab is behind a dust screen (stops shots) until
 * both are down, and ends the fight. As with the other bosses the plan's 40 hits per zone were a
 * placeholder: 4000 (×10) each, to be settled in playtests.
 */
export const ZONE_HP = 4000;
export const EXCAVATOR_HP = 3 * ZONE_HP;
export const EXCAVATOR_MARKS = [2 / 3, 1 / 3];
export const ROLL = 30;

export type ArmId = 'wheel' | 'boom' | 'cab';
export type Attack = ArmId;
export interface ExcPart extends BossPart {
  id: ArmId;
  /** Offset from the machine's centre. */
  dx: number;
  dy: number;
}
export interface ExcavatorState {
  parts: ExcPart[];
  cd: number;
  tele: { attacks: Attack[]; left: number } | null;
  turn: number;
  /** Rotation of the bucket wheel and a counter of boom attacks (every second one blows the dust curtain). */
  spin: number;
  pours: number;
}

export const TELEGRAPH = 0.8;
export const ATTACK_GAP = [2.6, 3.2, 1.3];
/**
 * Phase 3 since 2026-12-28 (owner: too harmless; the cab was alone with 3 shots every 1.8 s): the cab fires sooner and sends a
 * second, slower volley after the first, and every second time the wrecked wheel spits coal lumps once more.
 */
export const CAB_GAP_HARD = 1.1;
export const CAB_SECOND = { normal: 2, hard: 4, turn: 0.26, speed: 78 };
const PARTS = [
  { id: 'wheel', dx: -108, dy: 40, r: 30 },
  { id: 'boom', dx: 100, dy: 20, r: 26 },
  // the cab sits low at the foot of the tower (2026-12-12, after the sketch; was 50 above the centre)
  { id: 'cab', dx: 0, dy: 35, r: 22 },
] as const;
export const EXC_Y = 470;

export function createExcavator(): Boss {
  const parts: ExcPart[] = PARTS.map((p) => ({ id: p.id, dx: p.dx, dy: p.dy, x: FIELD_W / 2 + p.dx, y: EXC_Y + p.dy, r: p.r, hp: ZONE_HP, maxHp: ZONE_HP }));
  const core: BossPart = { x: FIELD_W / 2, y: EXC_Y, r: 22, hp: EXCAVATOR_HP, maxHp: EXCAVATOR_HP };
  return {
    kind: 'excavator', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    exc: { parts, cd: 1.8, tele: null, turn: 0, spin: 0, pours: 0 },
  };
}

export const excPart = (b: Boss, id: ArmId): ExcPart => b.exc!.parts.find((p) => p.id === id)!;
export const armsDown = (b: Boss) => (excPart(b, 'wheel').hp <= 0 ? 1 : 0) + (excPart(b, 'boom').hp <= 0 ? 1 : 0);
/** The cab can only be hurt once both arms are down. */
export const cabLocked = (b: Boss) => armsDown(b) < 2;

export function syncExcavator(b: Boss): void {
  b.core.hp = b.exc!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** The discharge boom is a slanting bar in its drawing, from BOOM_FROM to BOOM_TO around its part: a row of circles of
 * radius BOOM_R along it (2026-12-15; was one circle of r 26 in its middle, which left both ends untouchable). */
export const BOOM_FROM = { dx: -42, dy: 27 };
export const BOOM_TO = { dx: 52, dy: -18 };
export const BOOM_R = 11;

export function excavatorZones(b: Boss): BossZone[] {
  const locked = cabLocked(b);
  return b.exc!.parts
    .filter((p) => p.hp > 0 && (p.id !== 'cab' || !locked))
    .flatMap((p) => (p.id === 'boom'
      ? zoneChain(p, p.x + BOOM_FROM.dx, p.y + BOOM_FROM.dy, p.x + BOOM_TO.dx, p.y + BOOM_TO.dy, BOOM_R, 6)
      : [{ x: p.x, y: p.y, r: p.r, part: p }]));
}

/** The steel lid over the cab: it stops shots while an arm is still up (drawn as a lid since 2026-12-12). */
export function excavatorScreen(b: Boss): { x: number; y: number; r: number } | null {
  const cab = excPart(b, 'cab');
  return cab.hp > 0 && cabLocked(b) ? { x: cab.x, y: cab.y, r: cab.r + 3 } : null;
}

export function setExcavatorHealth(b: Boss, share: number): void {
  for (const p of b.exc!.parts) p.hp = p.maxHp * share;
  syncExcavator(b);
}

const aim = (w: World, x: number, y: number) => Math.atan2(w.player.y - y, w.player.x - x);

/** The bucket wheel throws coal lumps in arcs, a rotating fountain; later it throws more. */
function wheelFountain(w: World, b: Boss): void {
  const p = excPart(b, 'wheel');
  const n = 3 + Math.min(2, armsDown(b) + (b.phase > 0 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const lump = makeEnemy('coalLump', p.x, p.y - 10);
    lump.bvx = (i - (n - 1) / 2) * 55 + Math.sin(b.exc!.spin) * 30;
    lump.bvy = -(300 + 30 * (i % 3));
    if (!nearCloud(w, lump)) w.enemies.push(lump);
  }
}

/** The boom pours a line of lumps along its length; every second time dust bursts from its end as a curtain of embers with gaps. */
function boomPour(w: World, b: Boss): void {
  const e = b.exc!;
  const p = excPart(b, 'boom');
  for (let i = 0; i < 5; i++) {
    const lump = makeEnemy('coalLump', p.x - 70 + i * 36, p.y);
    lump.bvx = 0;
    lump.bvy = -(240 + 25 * (i % 2));
    if (!nearCloud(w, lump)) w.enemies.push(lump);
  }
  if (e.pours++ % 2 === 1 || b.phase >= 1) {
    const gaps = [90 + w.rand() * 60, 230 + w.rand() * 60];
    const v = 55 * w.stats.enemyShotSpeed;
    for (let x = 12; x <= FIELD_W - 12; x += 24) {
      if (gaps.some((g) => Math.abs(x - g) < 38)) continue;
      w.enemyShots.push({ x, y: FIELD_H - 20, vx: 0, vy: -v, r: 6 * ENEMY_SHOT_SCALE });
    }
  }
}

function cabBurst(w: World, b: Boss): void {
  const p = excPart(b, 'cab');
  const base = aim(w, p.x, p.y);
  for (let i = -1; i <= 1; i++) shoot(w, p.x, p.y - 12, base + i * 0.2, 100);
  if (b.phase < 2) return;
  const n = w.hard ? CAB_SECOND.hard : CAB_SECOND.normal;
  for (let i = 0; i < n; i++) shoot(w, p.x, p.y - 12, base + (i - (n - 1) / 2) * CAB_SECOND.turn, CAB_SECOND.speed);
}

function nextAttacks(b: Boss): Attack[] {
  const e = b.exc!;
  const down = armsDown(b);
  if (down === 0) return [(['wheel', 'boom', 'cab'] as Attack[])[e.turn % 3]];
  if (down === 1) return [excPart(b, 'wheel').hp > 0 ? 'wheel' : 'boom', 'cab'];
  return e.turn % 2 ? ['cab', 'wheel'] : ['cab'];
}

/**
 * Phase 1: wheel → boom → cab attack in turn. Phase 2 (wheel or boom down): the remaining arm and the cab
 * attack as a pair. Phase 3 (both down): the dust screen falls, the cab attacks faster and the machine rolls
 * faster. Every attack is announced 0.8 s ahead (warning lamp on that zone).
 */
export function stepExcavator(w: World, b: Boss, dt: number): void {
  const e = b.exc!;
  syncExcavator(b);
  b.phase = armsDown(b);
  e.spin += dt * (b.phase === 0 ? 2 : 3.5);
  b.x = FIELD_W / 2 + Math.sin(b.t * (b.phase === 2 ? 0.7 : 0.4)) * ROLL;
  b.core.x = b.x;
  for (const p of e.parts) {
    p.x = b.x + p.dx;
    p.y = EXC_Y + p.dy;
  }
  if (e.tele) {
    e.tele.left -= dt;
    if (e.tele.left <= 0) {
      const attacks = e.tele.attacks.filter((a) => a === 'cab' || excPart(b, a).hp > 0 || b.phase === 2);
      e.tele = null;
      for (const a of attacks) {
        if (a === 'wheel') wheelFountain(w, b);
        else if (a === 'boom') boomPour(w, b);
        else if (excPart(b, 'cab').hp > 0) cabBurst(w, b);
      }
      e.cd = b.phase === 2 && w.hard ? CAB_GAP_HARD : ATTACK_GAP[b.phase];
    }
    return;
  }
  e.cd -= dt;
  if (e.cd <= 0) {
    e.tele = { attacks: nextAttacks(b), left: TELEGRAPH };
    e.turn++;
  }
}
