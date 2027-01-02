import { CARDS, cardsFor, cloudScale, pairsOf, type CardId, type Levels } from './cards';
import { newExtraState } from './extras';
import { FIELD_W } from './field';
import { WASH_R, lv, markBlock, type World } from './sim';

/**
 * Schäfchenwolke (owner, 2026-12-30; plan 26 §4): no attack of its own. Every extra projectile rides on a small cloud that
 * follows the big one; only the big one can be hit. The run opens with a pick of two extras (`starters` in cards.ts).
 */

/** How much faster than on another cloud each extra fires here: they carry the whole damage. Measured one by one (plan 26 §5). */
export const FLOCK_PACE: Partial<Record<CardId, number>> = {
  drizzleVeil: 1.9, heatLightning: 3.2, rustShower: 3.1, acidShower: 3, hailShower: 1.2, windGust: 2.9, snowFlurry: 4.8,
  lightCurtain: 1.15, sunBehind: 1.5, pouchPour: 1.6, swirlRing: 2.6, whirlwind: 1, dryShower: 1.7, bloodFlakes: 3.1,
};
export const FLOCK = {
  /** Units between two neighbours, how much lower than the big cloud the first pair hangs, and how much higher each further pair. */
  gap: 36, low: 6, rise: 5,
  /** How fast the first pair follows (per second), and how much slower each further pair. */
  follow: 9, trail: 2,
  /** Where a small cloud's extra starts, below its middle; how far the small clouds stay from the field's edge. */
  mouth: 6, edge: 14,
  /** Herdentrieb: rate while the herd is spread over the field. Nachglühen's rate, as for the base attacks. */
  stampede: 2, afterglow: 1.5,
  /** Herdentrieb: guests that join for its time, and seconds they take to show up and to fade. */
  guests: 2, fade: 0.35,
  /** Rate in a fight with a boss or mid-boss: with one target, its spread-out shots miss more than a base attack (plan 26 §5). */
  boss: 1.4,
  /** Leittier, Dichte Herde per level, Weite Weide, Wollknäuel: seconds until a small cloud can catch again, and its reach. */
  bellwether: 1.25, tight: 0.08, wide: 1.5, wool: 12, reach: 13,
};

export interface Tuft { id: CardId; x: number; y: number; /** Seconds until it can catch a shot again (Wollknäuel). */ wool: number; /** A guest of the special: seconds since it came. */ guest?: number }

export const isFlock = (w: World) => w.avatar === 'flockCloud';
const PROJECTILES = new Set<string>(CARDS.filter((c) => c.projectile).map((c) => c.id));
/** The extras in the order they joined: a new one takes the next place at the herd's edge. */
export const herdOf = (levels: Levels) => Object.keys(levels).filter((id) => PROJECTILES.has(id) && (levels[id as CardId] ?? 0) > 0) as CardId[];

/** Leittier: the extra with the highest level, the first of them if several have it. */
export function bellwether(levels: Levels): CardId | null {
  const herd = herdOf(levels);
  return (levels.bellwether ?? 0) > 0 && herd.length ? herd.reduce((a, b) => ((levels[b] ?? 0) > (levels[a] ?? 0) ? b : a)) : null;
}

/**
 * Herdentrieb (owner, 2027-01-02): two extras the player does not own join at level 1 while it runs, each a partner of one that is
 * already there, so that their synergy works too. They never count as cards: shop, save data and achievements read `levels`.
 */
export function pickGuests(levels: Levels, random: () => number): CardId[] {
  const there = new Set<CardId>(herdOf(levels));
  const guests: CardId[] = [];
  const pairs = pairsOf('flockCloud');
  while (guests.length < FLOCK.guests) {
    const free = cardsFor('flockCloud').map((c) => c.id).filter((id) => PROJECTILES.has(id) && id !== 'whirlwind' && !there.has(id));
    const partners = free.filter((id) => pairs.some(({ cards: [a, b] }) => (a === id && there.has(b)) || (b === id && there.has(a))));
    const pool = partners.length ? partners : free;
    if (!pool.length) break;
    const id = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
    there.add(id);
    guests.push(id);
  }
  return guests;
}

/** Herdentrieb begins: the guests come ready to fire. */
export function inviteGuests(w: World): void {
  w.guests = pickGuests(w.levels, w.rand);
  const fresh = newExtraState();
  for (const id of w.guests) {
    w.extraCd[id] = FLOCK.fade;
    if (id === 'pouchPour') w.extra.pouch = { ...fresh.pouch, fill: 1 };
    if (id === 'lightCurtain') w.extra.veil = { ...fresh.veil, x: w.player.x, y: w.player.y };
  }
}

/** How much of a small cloud is to be seen: guests come and go softly. */
export const tuftAlpha = (w: World, t: Tuft) => (t.guest === undefined ? 1 : Math.max(0, Math.min(1, t.guest / FLOCK.fade, w.special.active / FLOCK.fade)));

/** How much faster an extra fires on the Schäfchenwolke than on the others. */
export function flockPace(w: World, id: CardId): number {
  return (w.boss || w.mid ? FLOCK.boss : 1) * (FLOCK_PACE[id] ?? 1) * (1 + FLOCK.tight * lv(w, 'tightFlock')) * (bellwether(w.levels) === id ? FLOCK.bellwether : 1)
    * (w.special.active > 0 ? FLOCK.stampede : w.special.afterglow > 0 ? FLOCK.afterglow : 1);
}

/** Place `i` in the herd, by turns left and right of the big cloud. */
const side = (i: number) => (i % 2 ? 1 : -1) * (Math.floor(i / 2) + 1);

/** The small cloud of an extra; null before its first step. */
export const tuftOf = (w: World, id: CardId) => w.tufts.find((t) => t.id === id) ?? null;

/** Where the small clouds want to be: beside the big one, or spread over the whole width while the herd stampedes. */
function goal(w: World, i: number, n: number): { x: number; y: number } {
  if (w.special.active > 0) {
    const rank = Array.from({ length: n }, (_, k) => side(k)).filter((s) => s < side(i)).length;
    return { x: (FIELD_W * (rank + 0.5)) / n, y: w.player.y + FLOCK.low };
  }
  const k = Math.abs(side(i));
  const gap = FLOCK.gap * Math.max(1, cloudScale(w.player.r) * 3) * (lv(w, 'widePasture') > 0 ? FLOCK.wide : 1);
  return { x: Math.max(FLOCK.edge, Math.min(FIELD_W - FLOCK.edge, w.player.x + side(i) * gap)), y: w.player.y + FLOCK.low - k * FLOCK.rise };
}

/** The small clouds follow, in the order their extras joined; Wollknäuel catches small shots that touch them. */
export function stepFlock(w: World, dt: number): void {
  if (w.special.active <= 0 && w.guests.length) {
    if (w.guests.includes('pouchPour')) w.extra.pouch = newExtraState().pouch;
    w.guests = [];
  }
  const herd = [...herdOf(w.levels), ...w.guests];
  w.tufts = herd.map((id, i) => {
    const to = goal(w, i, herd.length);
    const t = tuftOf(w, id) ?? (w.guests.includes(id) ? { id, x: w.player.x, y: w.player.y, wool: 0, guest: 0 } : { id, ...to, wool: 0 });
    if (t.guest !== undefined) t.guest += dt;
    const k = 1 - Math.exp(-dt * (FLOCK.follow - (w.special.active > 0 ? 0 : FLOCK.trail * (Math.abs(side(i)) - 1))));
    t.x += (to.x - t.x) * k;
    t.y += (to.y - t.y) * k;
    t.wool = Math.max(0, t.wool - dt);
    return t;
  });
  if (lv(w, 'ballOfWool') <= 0) return;
  for (const t of w.tufts) {
    if (t.wool > 0) continue;
    const s = w.enemyShots.find((o) => o.r > 0 && o.r <= WASH_R && !o.shape && (o.x - t.x) ** 2 + (o.y - t.y) ** 2 <= (FLOCK.reach + o.r) ** 2);
    if (!s) continue;
    s.r = -1;
    t.wool = FLOCK.wool;
    markBlock(w, s.x, s.y);
  }
}
