/** Upgrade cards implemented so far (subset of plan 02 §4 that needs no status effects or specials). */
export type CardId = 'heavyRain' | 'fatDrops' | 'downdraft' | 'broadFront' | 'soakedThrough' | 'compact' | 'updraft' | 'spray' | 'stormFront';
export type Rarity = 'common' | 'rare' | 'epic';
export type Category = 'weapon' | 'control' | 'risk';

export interface CardDef {
  id: CardId;
  category: Category;
  rarity: Rarity;
  max: number;
}

export const CARDS: CardDef[] = [
  { id: 'heavyRain', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'fatDrops', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'downdraft', category: 'weapon', rarity: 'common', max: 2 },
  { id: 'broadFront', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'soakedThrough', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'compact', category: 'control', rarity: 'common', max: 2 },
  { id: 'updraft', category: 'control', rarity: 'common', max: 2 },
  { id: 'spray', category: 'weapon', rarity: 'common', max: 2 },
  { id: 'stormFront', category: 'risk', rarity: 'epic', max: 1 },
];

export type Levels = Partial<Record<CardId, number>>;

export const BASE_FIRE_INTERVAL = 0.15;
/**
 * The cloud's hitbox is its drawn shape: an ellipse with this half-width (field units) and the
 * aspect ratio below. The cloud is drawn at one third of the texture size (playtest 6).
 */
export const BASE_HITBOX = 13;
export const HIT_ASPECT = 9 / 13;
export const CLOUD_DRAW_SCALE = 1 / 3;
/** Matches the drawn drop (about 10 units wide). */
export const BASE_DROP_RADIUS = 5;
export const BASE_DROP_SPEED = 520;
/** Widest gap between neighbouring drops of a volley. */
export const DROP_SPACING = 9;
/** Width of the cloud drawing in field units. */
export const CLOUD_WIDTH = 80; // texture width; drawn at CLOUD_DRAW_SCALE
/** The flat rain layer under the cloud is at least this much wider than the cloud. */
export const SHELF_MIN_FACTOR = 1.5;
/** Extra width of the rain layer on each side beyond the outermost drops. */
export const SHELF_MARGIN = 14;
/** Vertical offset of the rain layer (and the drops' start) below the cloud's centre, at normal size. */
export const SHELF_OFFSET = 20;

export interface Stats {
  fireInterval: number;
  /** Damage per drop in hit points of an enemy. */
  damage: number;
  dropRadius: number;
  dropSpeed: number;
  /** Number of enemies a drop passes through besides the first. */
  pierce: number;
  hitbox: number;
  /** Multiplier on touch / key movement. */
  move: number;
  /** Drops per volley, side by side. */
  drops: number;
  /** Gap between neighbouring drops. */
  dropSpacing: number;
  /** Width of the flat rain layer under the cloud; it grows with the drop front. */
  shelfWidth: number;
}

/** Derive all numbers from the owned cards; the formulas follow plan 02. */
export function computeStats(levels: Levels): Stats {
  const L = (id: CardId) => levels[id] ?? 0;
  const hitbox = BASE_HITBOX * 0.85 ** L('compact') * 1.25 ** L('stormFront');
  const dropRadius = BASE_DROP_RADIUS * (1 + 0.15 * L('fatDrops'));
  const drops = 1 + L('broadFront') + 2 * L('spray');
  const dropSpacing = drops > 1 ? DROP_SPACING : 0;
  const front = (drops - 1) * dropSpacing + 2 * dropRadius;
  return {
    fireInterval: BASE_FIRE_INTERVAL / (1 + 0.2 * L('heavyRain')),
    damage: (1 + 0.25 * L('fatDrops')) * (1 + 0.1 * L('downdraft')) * (1 + 0.5 * L('stormFront')) * 0.85 ** L('spray'),
    dropRadius,
    dropSpeed: BASE_DROP_SPEED * (1 + 0.3 * L('downdraft')),
    pierce: L('soakedThrough'),
    hitbox,
    move: 1 + 0.15 * L('updraft'),
    drops,
    dropSpacing,
    shelfWidth: Math.max(CLOUD_WIDTH * cloudScale(hitbox) * SHELF_MIN_FACTOR, front + 2 * SHELF_MARGIN),
  };
}

/** The cloud is drawn in proportion to its hitbox (a third of the texture at normal size): Compact shrinks it, Storm Front enlarges it. */
export function cloudScale(hitbox: number): number {
  return (CLOUD_DRAW_SCALE * hitbox) / BASE_HITBOX;
}

const WEIGHTS: Record<Rarity, number> = { common: 70, rare: 25, epic: 5 };

const RANK: Record<Rarity, number> = { common: 0, rare: 1, epic: 2 };

/**
 * Offer `count` different cards, weighted by rarity (70 / 25 / 5), never cards at their maximum.
 * `guarantee`: at least one offered card has this rarity or better (rare after an elite, epic
 * before the boss), as far as the pool has one. `random` returns a number in [0, 1).
 */
export function offerCards(levels: Levels, random: () => number = Math.random, count = 3, guarantee?: Rarity): CardDef[] {
  const pool = CARDS.filter((c) => (levels[c.id] ?? 0) < c.max);
  const picked: CardDef[] = [];
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((sum, c) => sum + WEIGHTS[c.rarity], 0);
    let roll = random() * total;
    let idx = pool.findIndex((c) => (roll -= WEIGHTS[c.rarity]) < 0);
    if (idx < 0) idx = pool.length - 1;
    picked.push(pool.splice(idx, 1)[0]);
  }
  if (guarantee && picked.length > 0 && !picked.some((c) => RANK[c.rarity] >= RANK[guarantee])) {
    const better = pool.filter((c) => RANK[c.rarity] >= RANK[guarantee]);
    if (better.length > 0) picked[picked.length - 1] = better[Math.floor(random() * better.length)];
  }
  return picked;
}

export function takeCard(levels: Levels, id: CardId): Levels {
  return { ...levels, [id]: (levels[id] ?? 0) + 1 };
}
