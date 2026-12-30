import { ANIMALS, ENEMY_DEFS, type EnemyKind } from './enemies';
import type { Spawn } from './waves';
import type { Enemy, World } from './sim';
import { logCoins } from './runStats';
import { EASY } from './difficulty';
import type { CampaignId } from './campaigns';
import { FIELD_H, FIELD_W } from './field';
import { GOLD_LIFE, GOLD_VALUE, RUN_COINS } from './modes';

/**
 * Coins (plan 02 §9): a defeated enemy drops coins in proportion to its points, so every section is worth about the
 * same; an elite adds a pile. Coins drift up to the cloud's height and hover there; once a coin comes within the
 * magnet radius it is caught: it flies straight to the cloud, ever faster, and is always collected. A coin that gets
 * too old before it is caught is lost.
 */
export const SECTION_COINS = 60;
/**
 * Section 1 is worth more (playtest statistics 2026-12-08: 5 of 13 runs ended in section 2, whose enemies have twice the
 * hit points of section 1, after a first shop that bought only one card): enough for two common cards or a rare one with change.
 */
export const FIRST_SECTION_COINS = 80;
export const ELITE_COINS = 20;
/** Radius in which coins are caught (64 since 2026-12-09, was 80: 20 % smaller, by decision). */
export const MAGNET_R = 64;
export const COIN_LIFE = 9;
/** A coin is collected this close to the cloud's centre. */
export const COLLECT_R = 18;
const RISE = 80;
/** Coins stop rising this far below the cloud's height. */
const HOVER = 10;
const PULL = 520;
/** Coins stay in view (owner, 2026-12-27): never closer to an edge of the field than this, so the whole coin shows. */
export const COIN_EDGE = 10;
/** A caught coin starts homing at least this fast (px/s). */
const HOME_SPEED = 220;

const inView = (c: { x: number; y: number }) => {
  c.x = Math.min(FIELD_W - COIN_EDGE, Math.max(COIN_EDGE, c.x));
  c.y = Math.min(FIELD_H - COIN_EDGE, Math.max(COIN_EDGE, c.y));
};

export interface Coin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  age: number;
  /** Once in the magnet's pull: flies straight to the cloud and cannot be lost. */
  caught?: boolean;
}

/** The points an enemy is worth in coins: flowers and animals are saved, not defeated, so they drop none; nor do the hard-only enemies (plan 15). */
export function coinPoints(kind: EnemyKind): number {
  const def = ENEMY_DEFS[kind];
  return def.flower || def.hard || ANIMALS.includes(kind) ? 0 : (def.points ?? def.hp);
}

/**
 * The points an enemy of the script brings in all: its own and those of the pieces it splits into (a fertiliser sack's
 * three pellets, a big snowball's two halves). Before 2026-12-13 the pieces were left out of the budget, so the prairie's
 * first section, full of sacks, paid about a third more coins than every other campaign's.
 */
export function coinWorth(kind: EnemyKind): number {
  const split = ENEMY_DEFS[kind].splits;
  return coinPoints(kind) + (split ? split.n * coinWorth(split.kind) : 0);
}

/** Coins per point of a section: its budget spread over the points of every enemy in its script, pieces included. */
export function coinRate(script: Spawn[], section = 2): number {
  const points = script.reduce((sum, s) => sum + coinWorth(s.kind), 0);
  return points > 0 ? (section === 1 ? FIRST_SECTION_COINS : SECTION_COINS) / points : 0;
}

/** Bounty (plan 25): when its elites come, as shares of the wave, where, and how many times the usual pile they drop. */
export const BOUNTY = { at: [0.3, 0.6], x: [100, 260], coins: 2 };
/** The elite each campaign's own waves know. */
export const BOUNTY_ELITE: Record<CampaignId, EnemyKind> = { city: 'oilDrop', forest: 'emberCone', mountains: 'yeti', ocean: 'plasticIslet', mine: 'smoulderingSeam', night: 'mirrorBall', prairie: 'pivotArm' };
/** The wave's script with Bounty's elites; a script without enemies (bosses, mid-bosses) stays empty. */
export function withBounty(script: Spawn[], campaign: CampaignId, length: number): Spawn[] {
  if (script.length === 0) return script;
  const extra = BOUNTY.at.map((at, i) => ({ t: at * length, kind: BOUNTY_ELITE[campaign], x: BOUNTY.x[i], bounty: true }));
  return [...script, ...extra].sort((a, b) => a.t - b.t);
}

/** `total` whole coins' worth in `n` coins: whole values only (2026-12-15: on "Einfach" an elite's pile of 24 was five
 * coins of 4.8, and the coin counter showed 67.99999999999999), the remainder one each on the first coins. */
export function scatter(w: World, x: number, y: number, n: number, total: number): void {
  const base = Math.floor(total / n);
  for (let i = 0; i < n; i++) {
    const value = base + (i < total - base * n ? 1 : 0);
    const a = w.rand() * Math.PI * 2;
    const v = 30 + w.rand() * 50;
    const coin = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, value, age: 0 };
    inView(coin);
    w.coinDrops.push(coin);
    if (w.log) logCoins(w, 'dropped', value);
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
    scatter(w, e.x, e.y, Math.floor(n / value), Math.floor(n / value) * value);
    if (n % value) scatter(w, e.x, e.y, 1, n % value);
  }
  if (def.elite) scatter(w, e.x, e.y, 5, Math.round((w.run ? RUN_COINS.elite : ELITE_COINS) * (w.easy ? EASY.coins : 1) * (w.run?.mods.includes('acid') ? 2 : 1) * (e.bounty ? BOUNTY.coins : 1)));
}

/** Überladung and Goldregen make a coin worth more; fractions add up until they make a whole coin (plan 13). */
function collect(w: World, c: Coin): void {
  const worth = c.value * (w.stats.coinValue ?? 1) * (w.run?.mods.includes('gold') ? GOLD_VALUE : 1);
  const carry = (w.coinCarry ?? 0) + worth;
  const whole = Math.floor(carry + 1e-9);
  w.coinCarry = carry - whole;
  w.coins += whole;
  if (w.log) logCoins(w, 'collected', c.value);
}

/** How long a coin waits to be collected: shorter under Goldregen (world tour). */
export const coinLife = (w: World) => (w.run?.mods.includes('gold') ? GOLD_LIFE : COIN_LIFE);

export function stepCoins(w: World, dt: number): void {
  const p = w.player;
  const left: Coin[] = [];
  for (const c of w.coinDrops) {
    c.age += dt;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const d = Math.hypot(dx, dy);
    if (w.status === 'playing' && d <= COLLECT_R) {
      collect(w, c);
      continue;
    }
    if (w.status === 'playing' && d <= MAGNET_R * (w.magnet ?? 1)) c.caught = true;
    if (c.caught) {
      // straight at the cloud, wherever it moves; a step that would pass it collects the coin
      const speed = Math.max(HOME_SPEED, Math.hypot(c.vx, c.vy)) + PULL * dt;
      if (w.status === 'playing' && speed * dt >= d - COLLECT_R) {
        collect(w, c);
        continue;
      }
      c.vx = (dx / (d || 1)) * speed;
      c.vy = (dy / (d || 1)) * speed;
    } else {
      // the burst slows down, then the coin drifts up to the cloud's height and hovers there until it fades
      const k = Math.exp(-3 * dt);
      const rise = c.y > p.y + HOVER ? -RISE : 0;
      c.vx *= k;
      c.vy = rise + (c.vy - rise) * k;
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (!c.caught) inView(c); // the burst stops at the edge of the field
    if (c.caught || c.age < coinLife(w)) left.push(c);
    else {
      w.lostCoins++;
      if (w.log) logCoins(w, 'expired', c.value);
    }
  }
  w.coinDrops = left;
}
