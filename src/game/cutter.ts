import { FIELD_H, FIELD_W } from './field';
import { fan, shoot } from './shots';
import { makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Clear-Cutter (plan 04 §6): a forest machine rolling along the floor of the field, half hidden in
 * the control zone, with two saw arms and a burner. These three are separate targets with their own
 * hit points; the cab cannot be hurt (it stops shots) until all three are down, which ends the fight.
 * The plan's 40 hits per part were a placeholder: the City's boss takes about 2000 hits, so each part
 * takes 500 here (×10 scale), for a fight of 90 to 120 s. To be settled in playtests.
 */
export const PART_HP = 5000;
export const CUTTER_HP = 3 * PART_HP;
export const CUTTER_PARTS = [
  { id: 'sawL', dx: -96, y: 505, r: 27 },
  { id: 'sawR', dx: 96, y: 505, r: 27 },
  { id: 'burner', dx: 50, y: 520, r: 20 },
] as const;
/** The cab: stops shots like the stack's lid, but is not a target. */
export const CAB = { y: 568, r: 32 };
/** Health fractions where the second and the third part are gone, for the boss bar's marks. */
export const CUTTER_MARKS = [2 / 3, 1 / 3];
/** The machine rolls this far left and right of the field's centre. */
const ROLL = 50;

export interface CutterPart extends BossPart {
  id: 'sawL' | 'sawR' | 'burner';
  /** Offset from the machine's centre. */
  dx: number;
}

export interface CutterState {
  parts: CutterPart[];
  sawCd: number;
  sawTurn: number;
  /** The arm that threw last and the seconds since (it swings up for a moment). */
  swing: { id: CutterPart['id']; t: number } | null;
  burnerCd: number;
  burstCd: number;
  ringCd: number;
  ringTurn: number;
}

export function createCutter(): Boss {
  const parts: CutterPart[] = CUTTER_PARTS.map((p) => ({ id: p.id, dx: p.dx, x: FIELD_W / 2 + p.dx, y: p.y, r: p.r, hp: PART_HP, maxHp: PART_HP }));
  const core: BossPart = { x: FIELD_W / 2, y: CAB.y, r: CAB.r, hp: CUTTER_HP, maxHp: CUTTER_HP };
  return {
    kind: 'cutter', x: FIELD_W / 2, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    cut: { parts, sawCd: 1.5, sawTurn: 0, swing: null, burnerCd: 2, burstCd: 1.5, ringCd: 2.5, ringTurn: 0 },
  };
}

/** The boss's health is the sum of its parts', for the one health bar. */
export function syncCutter(b: Boss): void {
  b.core.hp = b.cut!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** Targets that can be hit: every part that is still up. */
export function cutterZones(b: Boss): BossZone[] {
  return b.cut!.parts.filter((p) => p.hp > 0).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The cab stops shots until the fight is over. */
export function cutterShield(b: Boss): { x: number; y: number; r: number } | null {
  return b.core.hp > 0 ? { x: b.x, y: CAB.y, r: CAB.r } : null;
}

/** Parts down so far (0 to 3). */
export const partsDown = (b: Boss) => b.cut!.parts.filter((p) => p.hp <= 0).length;

/**
 * Phase 1: the saw arms swing up in turn and throw fans of 5 sparks (flying sawdust). Phase 2 (first part
 * down): the burner lights the undergrowth – lines of 3 ember sprites rise – and the remaining arm throws
 * faster. Phase 3 (second part down): aimed bursts and a slow arc of 6 sparks, and buds sprout in the safe
 * lanes as a hint where to fly. Every pattern leaves lanes.
 */
export function stepCutter(w: World, b: Boss, dt: number): void {
  const c = b.cut!;
  syncCutter(b);
  const down = partsDown(b);
  b.phase = Math.min(2, down);
  b.x = FIELD_W / 2 + Math.sin(b.t * 0.5) * ROLL;
  b.core.x = b.x;
  for (const p of c.parts) p.x = b.x + p.dx;
  if (c.swing) {
    c.swing.t += dt;
    if (c.swing.t > 0.5) c.swing = null;
  }
  const saws = c.parts.filter((p) => p.id !== 'burner' && p.hp > 0);
  const burner = c.parts.find((p) => p.id === 'burner' && p.hp > 0);

  // the arms take turns; the last one standing throws faster
  c.sawCd -= dt;
  if (c.sawCd <= 0 && saws.length > 0) {
    c.sawCd = down >= 1 ? 1.1 : 1.8;
    const saw = saws[c.sawTurn++ % saws.length];
    c.swing = { id: saw.id, t: 0 };
    fan(w, saw.x, saw.y - 22, Math.atan2(w.player.y - saw.y, w.player.x - saw.x), 5, 0.9, 90);
  }

  // phase 2 on: the burner lights the undergrowth, a line of 3 ember sprites rises
  if (burner && down >= 1) {
    c.burnerCd -= dt;
    if (c.burnerCd <= 0) {
      c.burnerCd = 5.5;
      const x0 = Math.min(FIELD_W - 70, Math.max(70, b.x + (w.rand() - 0.5) * 160));
      for (let i = -1; i <= 1; i++) w.enemies.push(makeEnemy('emberSprite', x0 + i * 50, FIELD_H + 17));
    }
  }

  if (down >= 2) {
    c.burstCd -= dt;
    if (c.burstCd <= 0) {
      c.burstCd = 2;
      fan(w, b.x, CAB.y - CAB.r - 6, Math.atan2(w.player.y - CAB.y, w.player.x - b.x), 3, 0.3, 100);
    }
    c.ringCd -= dt;
    if (c.ringCd <= 0) {
      c.ringCd = 3.6;
      // six sparks over the upper half, shifted every round so the lanes alternate
      const shift = c.ringTurn++ % 2 ? Math.PI / 14 : -Math.PI / 14;
      const gaps: number[] = [];
      for (let i = 0; i < 6; i++) shoot(w, b.x, CAB.y - CAB.r - 6, -Math.PI + (i + 1) * (Math.PI / 7) + shift, 48);
      for (let i = 2; i <= 3; i++) gaps.push(-Math.PI + (i + 1.5) * (Math.PI / 7) + shift);
      // buds in the safe lanes: where the gaps between the sparks run, 70 units above the machine
      for (const a of gaps) {
        const x = Math.min(FIELD_W - 20, Math.max(20, b.x + (Math.cos(a) / -Math.sin(a)) * 70));
        w.enemies.push(makeEnemy('bud', x, FIELD_H + 15));
      }
    }
  }
}

/** Test aid and boss test: set every part to the same share of its hit points. */
export function setCutterHealth(b: Boss, share: number): void {
  for (const p of b.cut!.parts) p.hp = p.maxHp * share;
  syncCutter(b);
}
