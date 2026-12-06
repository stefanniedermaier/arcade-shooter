import { ANIMALS, ENEMY_DEFS, type EnemyKind } from './enemies';
import type { Spawn } from './waves';
import type { Enemy, World } from './sim';

/**
 * Coins (plan 02 §9): a defeated enemy drops coins in proportion to its points, so every section is worth about the
 * same; an elite adds a pile. Coins drift up to the cloud's height and hover there; within the magnet radius they fly
 * to the cloud. A coin that gets too old is lost.
 */
export const SECTION_COINS = 60;
export const ELITE_COINS = 20;
export const MAGNET_R = 80;
export const COIN_LIFE = 9;
/** A coin is collected this close to the cloud's centre. */
export const COLLECT_R = 18;
const RISE = 80;
/** Coins stop rising this far below the cloud's height. */
const HOVER = 10;
const PULL = 520;

export interface Coin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  age: number;
}

/** The points an enemy is worth in coins: flowers and animals are saved, not defeated, so they drop none. */
export function coinPoints(kind: EnemyKind): number {
  const def = ENEMY_DEFS[kind];
  return def.flower || ANIMALS.includes(kind) ? 0 : (def.points ?? def.hp);
}

/** Coins per point of a section: its budget spread over the points of every enemy in its script. */
export function coinRate(script: Spawn[]): number {
  const points = script.reduce((sum, s) => sum + coinPoints(s.kind), 0);
  return points > 0 ? SECTION_COINS / points : 0;
}

function scatter(w: World, x: number, y: number, n: number, value: number): void {
  for (let i = 0; i < n; i++) {
    const a = w.rand() * Math.PI * 2;
    const v = 30 + w.rand() * 50;
    w.coinDrops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, value, age: 0 });
  }
}

/** The coins of a defeated enemy; fractions add up over the section. */
export function dropCoins(w: World, e: Enemy): void {
  const def = ENEMY_DEFS[e.kind];
  w.coinFrac += coinPoints(e.kind) * w.coinRate;
  const n = Math.floor(w.coinFrac);
  w.coinFrac -= n;
  if (n > 0) {
    // at most 6 coins on screen per enemy: bigger ones then
    const value = Math.ceil(n / 6);
    scatter(w, e.x, e.y, Math.floor(n / value), value);
    if (n % value) scatter(w, e.x, e.y, 1, n % value);
  }
  if (def.elite) scatter(w, e.x, e.y, 5, ELITE_COINS / 5);
}

export function stepCoins(w: World, dt: number): void {
  const p = w.player;
  const left: Coin[] = [];
  for (const c of w.coinDrops) {
    c.age += dt;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy);
    if (w.status === 'playing' && d <= COLLECT_R) {
      w.coins += c.value;
      continue;
    }
    if (w.status === 'playing' && d <= MAGNET_R) {
      c.vx += (dx / (d || 1)) * PULL * dt;
      c.vy += (dy / (d || 1)) * PULL * dt;
    } else {
      // the burst slows down, then the coin drifts up to the cloud's height and hovers there until it fades
      const k = Math.exp(-3 * dt);
      const rise = c.y > p.y + HOVER ? -RISE : 0;
      c.vx *= k;
      c.vy = rise + (c.vy - rise) * k;
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.age < COIN_LIFE && c.y > -10) left.push(c);
  }
  w.coinDrops = left;
}
