import { ANIMALS, ENEMY_DEFS, ICE_GROW, ICE_HP, lookOf, type EnemyKind } from './enemies';
import { HIT_ASPECT } from './cards';
import { FIELD_H, FIELD_W } from './field';
import type { Enemy, World } from './sim';

export function makeEnemy(kind: EnemyKind, x: number, y: number, ice = false): Enemy {
  const def = ENEMY_DEFS[kind];
  const e: Enemy = { kind, x, y, baseX: x, hp: def.hp, r: def.r, age: 0, phase: x * 0.05, look: Math.floor(Math.abs(x)) % 3, fireCd: Math.min(def.fireInterval, 0.5), spawnCd: def.spawnInterval };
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
 * How many spots the meadow may hold by the end of each section (2026-12-10): a few at first, more with every
 * section, the rest in the boss fight.
 */
export const MEADOW_CAP = [3, 7, 12, 18, 24];
export const meadowCap = (w: Pick<World, 'section' | 'boss'>) => (w.boss ? MEADOW_MAX : (MEADOW_CAP[w.section - 1] ?? MEADOW_MAX));
/**
 * The spots' colours take turns in a mixed order (pink, white, blue in equal shares): the look of the flower that
 * bloomed depends on where it grew, and that left the meadow almost all one colour.
 */
export const MEADOW_MIX = [0, 1, 2, 1, 2, 0, 2, 0, 1];
/**
 * Spots of the meadow along the ground: a fixed slot per bloomed flower, two staggered rows across the field, so the
 * flowers never overlap (visual only). The slots fill in a spread-out order (7 and MEADOW_MAX share no factor).
 */
export function meadowSpot(i: number): { x: number; y: number } {
  const slot = (i * 7) % MEADOW_MAX;
  const row = slot % 2;
  return { x: 12 + Math.floor(slot / 2) * 23 + row * 11.5, y: 488 + row * 12 };
}

/** An enemy is drawn up to this much wider than it is hit (the smog puff's billows). */
const DRAWN_WIDTH = 1.4;
/**
 * Enemies stay in view at the sides (owner, 2026-12-27): the range of `baseX` in which the whole enemy, its sway included,
 * is inside the field. They still come from below and leave at the top; what crosses the field on a cable or a line, the
 * hard-only enemies and the mid-bosses move by their own rules.
 */
export function roam(e: Enemy): { lo: number; hi: number } {
  const m = e.r * DRAWN_WIDTH + ENEMY_DEFS[e.kind].swayAmp;
  return { lo: m, hi: FIELD_W - m };
}
const roams = (e: Enemy) => !ENEMY_DEFS[e.kind].cable && !ENEMY_DEFS[e.kind].hard && e.endX === undefined;
/** Moves an enemy's `baseX` back into its range; the side it had left (1 = left, -1 = right, 0 = none) points inwards. */
export function keepInView(e: Enemy): -1 | 0 | 1 {
  if (!roams(e)) return 0;
  const { lo, hi } = roam(e);
  const inward = e.baseX < lo ? 1 : e.baseX > hi ? -1 : 0;
  if (inward) e.baseX = inward > 0 ? lo : hi;
  return inward;
}

/** Room kept between a new enemy and the others, and how far it may move sideways to find a free place. */
export const SPAWN_GAP = 10;
export const SPAWN_SHIFT = 40;
/**
 * True if `e` touches another enemy on the field (moths circle their lamp and are left out). With `settled`, one still
 * rising from the bottom edge counts at the place it rises to (for objects on the ground finding their own place).
 */
function crowded(w: World, e: Enemy, settled = false): boolean {
  return w.enemies.some((o) => o !== e && o.hp > 0 && !ENEMY_DEFS[o.kind].moth && (o.x - e.x) ** 2 + ((settled ? (o.riseTo ?? o.y) : o.y) - e.y) ** 2 < (o.r + e.r + SPAWN_GAP) ** 2);
}
/**
 * Enemies never spawn into each other (changed 2026-12-06): a new enemy that would touch one already there moves sideways a
 * little (at most `SPAWN_SHIFT`, so the wave keeps its shape); if that is not enough, one from below starts further down and
 * enters a moment later. Objects on the ground (or on a terrace) only move sideways, as far as needed.
 */
export function placeFree(w: World, e: Enemy, fixed: boolean): void {
  // where the enemy really is: its sway moves it off `baseX` from the first frame on
  const def = ENEMY_DEFS[e.kind];
  const at = (bx: number) => {
    e.baseX = bx;
    e.x = bx + Math.sin(e.age * def.swaySpeed + e.phase) * def.swayAmp;
  };
  keepInView(e);
  const x0 = e.baseX;
  const { lo, hi } = roams(e) ? roam(e) : { lo: e.r + 4, hi: FIELD_W - e.r - 4 };
  at(x0);
  if (!crowded(w, e, fixed)) return;
  const reach = fixed ? FIELD_W : SPAWN_SHIFT;
  for (let d = 6; d <= reach; d += 6) {
    for (const x of [x0 + d, x0 - d]) {
      if (x < Math.max(lo, e.r + 4) || x > Math.min(hi, FIELD_W - e.r - 4)) continue;
      at(x);
      if (!crowded(w, e, fixed)) return;
    }
  }
  at(x0);
  if (fixed) return;
  for (let i = 0; i < 300 && crowded(w, e); i++) e.y += 6;
}

/** Room kept between the cloud's hitbox and an enemy that appears on the field (not from beyond its edge). */
export const SPAWN_SAFE = 30;
/** Speed (units/s) at which objects on the ground and blast charges rise from the bottom edge to their place. */
export const RISE_SPEED = 150;
/** True if `e` would appear in or right next to the cloud: such an enemy is not spawned at all (changed 2026-12-09; flowers may). */
export function nearCloud(w: World, e: Enemy): boolean {
  if (ENEMY_DEFS[e.kind].flower) return false; // flowers are harmless: the cloud floats over them
  const rx = w.player.r + e.r + SPAWN_SAFE;
  const ry = w.player.r * HIT_ASPECT + e.r + SPAWN_SAFE;
  return ((w.player.x - e.x) / rx) ** 2 + ((w.player.y - e.y) / ry) ** 2 <= 1;
}

/**
 * Put a new enemy on the field at a free place (see `placeFree`). With `rise` it starts below the bottom edge and rises
 * to that place (objects on the ground, blast charges): nothing pops up out of nowhere where the cloud may be.
 * An enemy that would still appear in or next to the cloud is left out.
 */
export function addEnemy(w: World, e: Enemy, fixed = false, rise = false): void {
  placeFree(w, e, fixed);
  if (rise) {
    e.riseTo = e.y;
    e.y = FIELD_H + e.r + 4;
    // below the edge, too, it starts clear of what is coming up there
    for (let i = 0; i < 300 && crowded(w, e); i++) e.y += 6;
  }
  if (nearCloud(w, e)) return;
  w.enemies.push(e);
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
  e.end = 'saved';
  w.blooms++;
  w.score += Math.round(flower.points * (w.run?.points ?? 1));
  if (w.special.active <= 0) w.special.charge = Math.min(w.stats.specialCharges, w.special.charge + flower.charge);
  w.bloomFx.push({ x: e.x, y: e.y, kind: e.kind, look, life: BLOOM_TIME });
  // freed animals fly or swim off; only flowers stay in the meadow, and only every MEADOW_EVERY-th of them, up to the
  // section's cap; the spots never move or change colour
  if (!ANIMALS.includes(e.kind) && w.blooms % MEADOW_EVERY === 0 && w.meadow.length < meadowCap(w)) w.meadow.push(MEADOW_MIX[w.meadow.length % MEADOW_MIX.length]);
}

/** `n` thirsty buds sprout where an enemy was put out (disposable grill, ember cone). */
export function sprout(w: World, e: { x: number; y: number }, n: number, kind: EnemyKind = 'bud'): void {
  for (let i = 0; i < n; i++) addEnemy(w, makeEnemy(kind, e.x + (i - (n - 1) / 2) * 22, e.y));
}
