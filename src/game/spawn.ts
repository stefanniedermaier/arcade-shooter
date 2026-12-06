import { ANIMALS, ENEMY_DEFS, ICE_GROW, ICE_HP, lookOf, type EnemyKind } from './enemies';
import type { Enemy, World } from './sim';

export function makeEnemy(kind: EnemyKind, x: number, y: number, ice = false): Enemy {
  const def = ENEMY_DEFS[kind];
  const e: Enemy = { kind, x, y, baseX: x, hp: def.hp, r: def.r, age: 0, phase: x * 0.05, fireCd: Math.min(def.fireInterval, 0.5), spawnCd: def.spawnInterval };
  // coal lumps are flung up from where they are, fanning out a little (deterministic from the place, the waves can override it)
  if (def.ballistic) {
    const h = Math.abs(Math.floor(x * 7 + y * 3)) % 5;
    e.bvx = (h - 2) * 35;
    e.bvy = def.ballistic.v > 0 ? -def.ballistic.v * (0.85 + 0.075 * ((h * 3) % 5)) : 0;
  }
  // frozen in an ice block (plan 05 §3): a second health bar in front, and the block is bigger than the enemy
  if (ice) {
    e.ice = ICE_HP;
    e.r = def.r * ICE_GROW;
  }
  return e;
}

/** Seconds a bloom is drawn, and how many spots the meadow along the ground has (one per slot, they never overlap). */
export const BLOOM_TIME = 1.2;
export const MEADOW_MAX = 30;
/** Only every n-th bloomed flower leaves a spot in the meadow, so it fills up slowly over the run. */
export const MEADOW_EVERY = 5;
/**
 * Spots of the meadow along the ground: a fixed slot per bloomed flower, two staggered rows across the field, so the
 * flowers never overlap (visual only). The slots fill in a spread-out order (7 and MEADOW_MAX share no factor).
 */
export function meadowSpot(i: number): { x: number; y: number } {
  const slot = (i * 7) % MEADOW_MAX;
  const row = slot % 2;
  return { x: 12 + Math.floor(slot / 2) * 23 + row * 11.5, y: 488 + row * 12 };
}

/** Extra points when a boss falls. */
export const WIN_BONUS = 2000;

/**
 * A flower whose hit points are gone opens instead of bursting (plan 04 §3): points, a little special
 * charge, a short bloom animation, and a coloured spot in the meadow at the field's edge. It is no kill.
 */
export function bloom(w: World, e: Enemy): void {
  const flower = ENEMY_DEFS[e.kind].flower!;
  const look = lookOf(e);
  w.blooms++;
  w.score += flower.points;
  if (w.special.active <= 0) w.special.charge = Math.min(w.stats.specialCharges, w.special.charge + flower.charge);
  w.bloomFx.push({ x: e.x, y: e.y, kind: e.kind, look, life: BLOOM_TIME });
  // freed animals fly or swim off; only flowers stay in the meadow, and only every MEADOW_EVERY-th of them
  // once full, the meadow stays as it is: the spots never move or change colour
  if (!ANIMALS.includes(e.kind) && w.blooms % MEADOW_EVERY === 0 && w.meadow.length < MEADOW_MAX) w.meadow.push(look);
}

/** `n` thirsty buds sprout where an enemy was put out (disposable grill, ember cone). */
export function sprout(w: World, e: { x: number; y: number }, n: number, kind: EnemyKind = 'bud'): void {
  for (let i = 0; i < n; i++) w.enemies.push(makeEnemy(kind, e.x + (i - (n - 1) / 2) * 22, e.y));
}
