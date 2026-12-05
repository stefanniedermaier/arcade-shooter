import { ENEMY_DEFS, ICE_GROW, ICE_HP, lookOf, type EnemyKind } from './enemies';
import type { Enemy, World } from './sim';

export function makeEnemy(kind: EnemyKind, x: number, y: number, ice = false): Enemy {
  const def = ENEMY_DEFS[kind];
  const e: Enemy = { kind, x, y, baseX: x, hp: def.hp, r: def.r, age: 0, phase: x * 0.05, fireCd: Math.min(def.fireInterval, 0.5), spawnCd: def.spawnInterval };
  // frozen in an ice block (plan 05 §3): a second health bar in front, and the block is bigger than the enemy
  if (ice) {
    e.ice = ICE_HP;
    e.r = def.r * ICE_GROW;
  }
  return e;
}

/** Seconds a bloom is drawn, and how many bloomed flowers the meadow at the field's edge keeps. */
export const BLOOM_TIME = 1.2;
export const MEADOW_MAX = 40;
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
  w.meadow.push(look);
  if (w.meadow.length > MEADOW_MAX) w.meadow.shift();
}

/** `n` thirsty buds sprout where an enemy was put out (disposable grill, ember cone). */
export function sprout(w: World, e: { x: number; y: number }, n: number, kind: EnemyKind = 'bud'): void {
  for (let i = 0; i < n; i++) w.enemies.push(makeEnemy(kind, e.x + (i - (n - 1) / 2) * 22, e.y));
}
