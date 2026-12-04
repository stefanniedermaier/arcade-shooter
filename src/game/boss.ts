import { ENEMY_DEFS, ENEMY_SHOT_RADIUS } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import type { Boss, Chimney, World } from './sim';

/** Plan 03 §4 starting values: three chimneys of about 40 hits each. */
export const CHIMNEY_HP = 400;
export const CHIMNEY_R = 26;
export const CHIMNEY_Y = FIELD_H - 120;
const OFFSETS = [-110, 0, 110];
/** Seconds the stack takes to collapse after its last chimney falls, before the run is won (plan 03 §4). */
export const COLLAPSE_TIME = 2;
/** Seconds between volleys per chimney in phases 1, 2 and 3. */
const INTERVALS = [2.6, 2.4, 2.2];

export function createBoss(): Boss {
  const chimneys: Chimney[] = OFFSETS.map((dx, i) => ({ dx, x: FIELD_W / 2 + dx, y: CHIMNEY_Y, hp: CHIMNEY_HP, maxHp: CHIMNEY_HP, r: CHIMNEY_R, cd: 1.5 + i * 0.9 }));
  return { x: FIELD_W / 2, y: FIELD_H, chimneys, phase: 0, t: 0, bottleCd: 2, ringCd: 3 };
}

/** Remaining chimney hit points as a fraction of the total (for the health bar). */
export function bossHealth(b: Boss): number {
  const total = b.chimneys.reduce((s, c) => s + c.maxHp, 0);
  return b.chimneys.reduce((s, c) => s + Math.max(0, c.hp), 0) / total;
}

function volley(w: World, x: number, y: number, base: number, count: number, arc: number, speed: number): void {
  for (let i = 0; i < count; i++) {
    const a = count > 1 ? base + (i / (count - 1) - 0.5) * arc : base;
    const v = speed * w.stats.enemyShotSpeed; // Heat Storm makes enemy shots faster
    w.enemyShots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: ENEMY_SHOT_RADIUS });
  }
}

/**
 * Phase 1: chimneys fire alternating fans. Phase 2 (one down): a conveyor sends lines of bottles.
 * Phase 3 (two down): the last chimney fires fans and slow rings, smog darkens the field.
 * Phases 2 and 3 are deliberately sparse: slower volleys, fewer shots, longer pauses.
 * Every pattern leaves lanes, so a small hitbox can pass without special cards.
 */
export function stepBoss(w: World, dt: number): void {
  const b = w.boss;
  if (!b) return;
  b.t += dt;
  b.x = FIELD_W / 2 + Math.sin(b.t * 0.5) * 40;

  const alive = b.chimneys.filter((c) => c.hp > 0);
  if (alive.length === 0) {
    // the stack collapses and the sky clears; nothing is left that could hit the cloud
    if (b.down === undefined) b.down = 0;
    b.down += dt;
    w.enemyShots = [];
    w.enemies = [];
    if (b.down >= COLLAPSE_TIME) w.status = 'won';
    return;
  }
  b.phase = b.chimneys.length - alive.length;

  for (const c of b.chimneys) {
    c.x = b.x + c.dx;
    c.y = CHIMNEY_Y;
  }
  for (const c of alive) {
    c.cd -= dt;
    if (c.cd > 0) continue;
    c.cd = INTERVALS[b.phase];
    const aim = Math.atan2(w.player.y - c.y, w.player.x - c.x);
    if (b.phase === 2) volley(w, c.x, c.y, aim, 5, 1.1, 75);
    else volley(w, c.x, c.y, aim, 5, 0.9, 80);
  }

  if (b.phase >= 1) {
    b.bottleCd -= dt;
    if (b.bottleCd <= 0) {
      b.bottleCd = 6.5;
      const def = ENEMY_DEFS.plasticBottle;
      for (const x of [70, 180, 290]) {
        w.enemies.push({ kind: 'plasticBottle', x, y: FIELD_H + def.r + 4, baseX: x, hp: def.hp, r: def.r, age: 0, phase: x * 0.05, fireCd: def.fireInterval });
      }
    }
  }
  if (b.phase >= 2) {
    b.ringCd -= dt;
    if (b.ringCd <= 0) {
      b.ringCd = 5;
      volley(w, alive[0].x, alive[0].y, b.t, 6, Math.PI * 2 * (5 / 6), 50);
    }
  }
}
