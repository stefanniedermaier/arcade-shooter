import { FIELD_H, FIELD_W } from './field';
import { shoot } from './shots';
import { addEnemy, makeEnemy } from './spawn';
import type { Boss, BossPart, BossZone, World } from './sim';

/**
 * The Garbage Maelstrom (plan 06 §6): a whirlpool of trash seen from above, in the lower half of the
 * field. Three trash knots orbit its centre with the spiral; they are separate targets with their own
 * hit points. The ember eye in the centre is the last target and is covered (stops shots) until two
 * knots are down. As with the other bosses the plan's 40 hits were a placeholder: 4000 (×10) per knot
 * and 3000 for the eye, to be settled in playtests.
 */
export const KNOT_HP = 4000;
export const EYE_HP = 3000;
export const MAELSTROM_HP = 3 * KNOT_HP + EYE_HP;
export const CENTRE = { x: FIELD_W / 2, y: 470 };
/** The knots ride on the spiral at this distance from the centre. */
export const ORBIT = 92;
export const KNOT_R = 24;
export const EYE_R = 18;
/** Turn speed of the spiral per phase in radians per second (the sign is the direction: phase 2 reverses). */
export const SPIN = [0.35, -0.55, 0.45];
/** Seconds between the knots' volleys per phase, and the ring / burst rhythm of the eye. */
export const KNOT_GAP = [2.6, 2, 1.9];
export const EYE_BURST_GAP = 2.4;
export const EYE_RING_GAP = 4.5;
/** Health fractions where the second and the third target are gone, for the boss bar's marks. */
export const MAELSTROM_MARKS = [2 / 3, 1 / 3];

export interface KnotPart extends BossPart {
  id: 'knot' | 'eye';
  /** Angle of a knot on the spiral relative to the spiral's turn (radians). */
  off: number;
}

export interface MaelstromState {
  parts: KnotPart[];
  /** Turn of the whole spiral. */
  angle: number;
  knotCd: number;
  burstCd: number;
  ringCd: number;
  slickCd: number;
  animalCd: number;
  ringTurn: number;
}

export function createMaelstrom(): Boss {
  const parts: KnotPart[] = [0, 1, 2].map((i) => ({ id: 'knot', off: (i * Math.PI * 2) / 3, x: CENTRE.x + ORBIT, y: CENTRE.y, r: KNOT_R, hp: KNOT_HP, maxHp: KNOT_HP }));
  parts.push({ id: 'eye', off: 0, x: CENTRE.x, y: CENTRE.y, r: EYE_R, hp: EYE_HP, maxHp: EYE_HP });
  const core: BossPart = { x: CENTRE.x, y: CENTRE.y, r: EYE_R, hp: MAELSTROM_HP, maxHp: MAELSTROM_HP };
  return {
    kind: 'maelstrom', x: CENTRE.x, t: 0, phase: 0, core, pipesOut: false, drones: [], fanCd: 0, pipeCd: 0, pipeTurn: 0, wallCd: 0, wallGap: 0, spiralCd: 0, spiralAngle: 0, round: 0, roundT: 0,
    mael: { parts, angle: 0, knotCd: 1.8, burstCd: 2, ringCd: 3, slickCd: 3, animalCd: 2, ringTurn: 0 },
  };
}

export const knots = (b: Boss) => b.mael!.parts.filter((p) => p.id === 'knot');
export const eyePart = (b: Boss) => b.mael!.parts.find((p) => p.id === 'eye')!;
export const knotsDown = (b: Boss) => knots(b).filter((p) => p.hp <= 0).length;
/** The eye is open (can be hurt) once two knots are down. */
export const eyeOpen = (b: Boss) => knotsDown(b) >= 2;

export function syncMaelstrom(b: Boss): void {
  b.core.hp = b.mael!.parts.reduce((sum, p) => sum + Math.max(0, p.hp), 0);
}

/** Targets: every knot that is still up, and the eye when it is open. */
export function maelstromZones(b: Boss): BossZone[] {
  const open = eyeOpen(b);
  return b.mael!.parts.filter((p) => p.hp > 0 && (p.id === 'knot' || open)).map((p) => ({ x: p.x, y: p.y, r: p.r, part: p }));
}

/** The cover over the eye while two knots or more are still up: it stops shots without damage. */
export function maelstromVeil(b: Boss): { x: number; y: number; r: number } | null {
  return b.core.hp > 0 && !eyeOpen(b) ? { x: CENTRE.x, y: CENTRE.y, r: EYE_R + 2 } : null;
}

export function setMaelstromHealth(b: Boss, share: number): void {
  for (const p of b.mael!.parts) p.hp = p.maxHp * share;
  syncMaelstrom(b);
}

/**
 * Phase 1: the spiral turns slowly clockwise and each knot throws embers outward along its arm. Phase 2
 * (first knot down): the spiral reverses and speeds up, oil slicks rise from the centre and animals
 * drift in. Phase 3 (second knot down): the eye opens with aimed bursts of 3 and a slow ring of 8.
 */
export function stepMaelstrom(w: World, b: Boss, dt: number): void {
  const m = b.mael!;
  syncMaelstrom(b);
  const down = knotsDown(b);
  b.phase = Math.min(2, down);
  m.angle += SPIN[b.phase] * dt;
  for (const p of m.parts) {
    if (p.id === 'knot') {
      p.x = CENTRE.x + Math.cos(m.angle + p.off) * ORBIT;
      p.y = CENTRE.y + Math.sin(m.angle + p.off) * ORBIT * 0.8;
    }
  }
  const alive = knots(b).filter((p) => p.hp > 0);
  const turn = Math.sign(SPIN[b.phase]);

  // every knot throws two embers outward, skewed along the spiral arm
  m.knotCd -= dt;
  if (m.knotCd <= 0) {
    m.knotCd = KNOT_GAP[b.phase];
    for (const k of alive) {
      const a = Math.atan2(k.y - CENTRE.y, k.x - CENTRE.x) + 0.5 * turn;
      // only what rises towards the cloud is worth throwing: the rest would vanish at once
      for (const d of [-0.18, 0.18]) if (Math.sin(a + d) < 0.35) shoot(w, k.x, k.y, a + d, 70);
    }
  }

  if (down >= 1) {
    m.slickCd -= dt;
    if (m.slickCd <= 0) {
      m.slickCd = 5.5;
      addEnemy(w, makeEnemy('oilSlick', CENTRE.x + (w.rand() - 0.5) * 120, FIELD_H + 24));
    }
    // animals drift in around the rim: freeing them is a reward for risk
    m.animalCd -= dt;
    if (m.animalCd <= 0) {
      m.animalCd = 6;
      addEnemy(w, makeEnemy(w.rand() < 0.5 ? 'fish' : 'gull', w.rand() < 0.5 ? 30 : FIELD_W - 30, FIELD_H + 16));
    }
  }

  const eye = eyePart(b);
  if (eyeOpen(b) && eye.hp > 0) {
    m.burstCd -= dt;
    if (m.burstCd <= 0) {
      m.burstCd = EYE_BURST_GAP;
      const base = Math.atan2(w.player.y - eye.y, w.player.x - eye.x);
      for (let i = -1; i <= 1; i++) shoot(w, eye.x, eye.y - 14, base + i * 0.2, 95);
    }
    m.ringCd -= dt;
    if (m.ringCd <= 0) {
      m.ringCd = EYE_RING_GAP;
      const shift = m.ringTurn++ % 2 ? Math.PI / 8 : 0;
      for (let i = 0; i < 8; i++) {
        const a = shift + (i * Math.PI * 2) / 8;
        if (Math.sin(a) < 0.2) shoot(w, eye.x, eye.y, a, 45);
      }
    }
  }
}
