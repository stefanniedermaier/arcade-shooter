/** Upgrade cards of plan 02 §4 for the rain cloud and the thundercell. */
export type CardId = 'heavyRain' | 'fatDrops' | 'downdraft' | 'broadFront' | 'soakedThrough' | 'aftershower' | 'compact' | 'updraft' | 'quench' | 'haze' | 'spray' | 'stormFront' | 'endlessRain' | 'heatStorm' | 'humidAir' | 'staticBuildup' | 'afterglow' | 'secondCell' | 'downpour' | 'puddles' | 'chainReaction' | 'flashover' | 'thunderclap' | 'wetness' | 'charged' | 'chilled' | 'gusts' | 'heatLightning' | 'snowFlurry' | 'sunBehind' | 'hailShower' | 'whirlwind' | 'drizzleVeil' | 'weatherFront' | 'refraction' | 'spectrum' | 'afterimage' | 'graupel' | 'iceCore' | 'whiteout' | 'whirlpool' | 'seaSpray' | 'stormEye' | 'downburst' | 'slipstream' | 'galeWarning' | 'corona' | 'stardust' | 'magnetStorm';
import { CAMPAIGN_DEFS, type CampaignId } from './campaigns';
import type { AvatarId } from './save';
export type Rarity = 'common' | 'rare' | 'epic';
export type Category = 'projectile' | 'weapon' | 'element' | 'control' | 'special' | 'risk';

export interface CardDef {
  id: CardId;
  category: Category;
  rarity: Rarity;
  max: number;
  /** Only offered to this avatar (default: all). */
  avatar?: AvatarId | AvatarId[];
  /** Not offered to this avatar (it has that projectile as its own). */
  not?: AvatarId | AvatarId[];
  /** Adds a further projectile type; the number of those is limited (plan 02 §2). */
  projectile?: true;
  /** Only offered while this holds (e.g. Quench needs drops, special cards need a special). */
  requires?: (levels: Levels, avatar: AvatarId) => boolean;
}

/** The cloud fires drops: the rain cloud's base weapon, or Drizzle Veil on the thundercell. */
export const hasDrops = (levels: Levels, avatar: AvatarId) => avatar === 'rainCloud' || (levels.drizzleVeil ?? 0) > 0;
/** Endless Rain takes the special away, so cards for the special are no longer offered. */
const hasSpecial = (levels: Levels) => !levels.endlessRain;

export const CARDS: CardDef[] = [
  { id: 'heavyRain', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'fatDrops', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'downdraft', category: 'weapon', rarity: 'common', max: 2 },
  { id: 'broadFront', avatar: ['rainCloud', 'hailCloud'], category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'soakedThrough', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'aftershower', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 1 },
  { id: 'compact', category: 'control', rarity: 'common', max: 2 },
  { id: 'updraft', category: 'control', rarity: 'common', max: 2 },
  { id: 'quench', category: 'control', rarity: 'epic', max: 1, requires: hasDrops },
  { id: 'haze', category: 'control', rarity: 'rare', max: 1 },
  { id: 'spray', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'humidAir', category: 'special', rarity: 'common', max: 3, requires: hasSpecial },
  { id: 'staticBuildup', category: 'special', rarity: 'common', max: 2, requires: hasSpecial },
  { id: 'afterglow', category: 'special', rarity: 'common', max: 1, requires: hasSpecial },
  { id: 'secondCell', category: 'special', rarity: 'rare', max: 1, requires: hasSpecial },
  { id: 'downpour', category: 'special', rarity: 'rare', max: 1, avatar: 'rainCloud', requires: hasSpecial },
  { id: 'puddles', category: 'special', rarity: 'rare', max: 1, avatar: 'rainCloud', requires: hasSpecial },
  { id: 'chainReaction', category: 'weapon', rarity: 'common', max: 3, avatar: 'thundercell' },
  { id: 'flashover', category: 'weapon', rarity: 'rare', max: 1, avatar: 'thundercell' },
  { id: 'thunderclap', category: 'special', rarity: 'rare', max: 1, avatar: 'thundercell', requires: hasSpecial },
  { id: 'wetness', category: 'element', rarity: 'common', max: 1 },
  { id: 'charged', category: 'element', rarity: 'common', max: 2 },
  { id: 'chilled', category: 'element', rarity: 'rare', max: 1 },
  { id: 'gusts', category: 'element', rarity: 'rare', max: 1, not: 'gustCloud' },
  { id: 'heatLightning', category: 'projectile', rarity: 'rare', max: 3, projectile: true, not: 'thundercell' },
  { id: 'snowFlurry', category: 'projectile', rarity: 'rare', max: 3, projectile: true },
  // Sun Behind pays off on the rain cloud through Sunshower; the thundercell has no drops for it (playtest 2026-12-09)
  { id: 'sunBehind', category: 'projectile', rarity: 'rare', max: 3, projectile: true, not: ['auroraCloud', 'thundercell'] },
  { id: 'hailShower', category: 'projectile', rarity: 'rare', max: 3, projectile: true, not: 'hailCloud' },
  { id: 'whirlwind', category: 'projectile', rarity: 'rare', max: 3, projectile: true, not: 'swirlCloud' },
  { id: 'drizzleVeil', category: 'projectile', rarity: 'common', max: 3, projectile: true, not: 'rainCloud' },
  { id: 'weatherFront', category: 'risk', rarity: 'rare', max: 1 },
  { id: 'stormFront', category: 'risk', rarity: 'epic', max: 1 },
  { id: 'endlessRain', category: 'risk', rarity: 'epic', max: 1 },
  { id: 'heatStorm', category: 'risk', rarity: 'rare', max: 1 },
  // Rainbow cloud (plan 04 §7): the avatar cards #35 to #37
  { id: 'refraction', category: 'weapon', rarity: 'common', max: 2, avatar: 'rainbowCloud' },
  { id: 'spectrum', category: 'special', rarity: 'rare', max: 1, avatar: 'rainbowCloud', requires: hasSpecial },
  { id: 'afterimage', category: 'weapon', rarity: 'rare', max: 1, avatar: 'rainbowCloud' },
  // Hail cloud (plan 05 §8): the avatar cards #38 to #40
  { id: 'graupel', category: 'weapon', rarity: 'common', max: 2, avatar: 'hailCloud' },
  { id: 'iceCore', category: 'weapon', rarity: 'rare', max: 1, avatar: 'hailCloud' },
  { id: 'whiteout', category: 'special', rarity: 'rare', max: 1, avatar: 'hailCloud', requires: hasSpecial },
  // Swirl cloud (plan 06 §8): the avatar cards #41 to #43
  { id: 'whirlpool', category: 'weapon', rarity: 'common', max: 2, avatar: 'swirlCloud' },
  { id: 'seaSpray', category: 'weapon', rarity: 'rare', max: 1, avatar: 'swirlCloud' },
  // Gust cloud (plan 07 §8): the avatar cards #44 to #46
  { id: 'downburst', category: 'weapon', rarity: 'common', max: 2, avatar: 'gustCloud' },
  { id: 'slipstream', category: 'control', rarity: 'rare', max: 1, avatar: 'gustCloud' },
  { id: 'galeWarning', category: 'weapon', rarity: 'rare', max: 1, avatar: 'gustCloud' },
  // Aurora cloud (plan 08 §8): the avatar cards #47 to #49
  { id: 'corona', category: 'weapon', rarity: 'common', max: 2, avatar: 'auroraCloud' },
  { id: 'stardust', category: 'special', rarity: 'rare', max: 1, avatar: 'auroraCloud', requires: hasSpecial },
  { id: 'magnetStorm', category: 'control', rarity: 'rare', max: 1, avatar: 'auroraCloud' },
  { id: 'stormEye', category: 'special', rarity: 'rare', max: 1, avatar: 'swirlCloud', requires: hasSpecial },
];

export type Levels = Partial<Record<CardId, number>>;

/** Status durations in seconds (plan 02 §3, §4) and the damage bonus of bolts on wet enemies. */
export const NASS_TIME = 3;
export const CHILL_TIME = 2;
export const GUST_TIME = 1;
export const NASS_BOLT_BONUS = 1.25;
export const CHILL_SLOW = 0.8;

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
/** Damage of a plain drop. Hit points and damage use a ×10 scale, so values stay whole numbers. */
export const BASE_DAMAGE = 10;
export const BASE_DROP_SPEED = 520;
/** Widest gap between neighbouring drops of a volley. */
export const DROP_SPACING = 14;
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
  /** Multiplier on the special's charge rate (Humid Air). */
  chargeRate: number;
  /** Charge added per kill, as a fraction of a full special (Static Build-up). */
  killCharge: number;
  /** How long Wolkenbruch lasts in seconds (Downpour). */
  specialDuration: number;
  /** Thundercell: jumps of the chain lightning after the first target, and damage kept per jump. */
  chainJumps: number;
  jumpKeep: number;
  /** Thundercell: seconds all enemies on screen are stunned when Unwetter starts. */
  stun: number;
  /** Special charges the cloud can store (Second Cell: 2); 0 = no special (Endless Rain). */
  specialCharges: number;
  /** Seconds of +50 % fire rate after the special ends (Afterglow). */
  afterglow: number;
  /** Wolkenbruch drops make enemies wet (Puddles). */
  puddles: boolean;
  /** Every 2nd base volley splits into 3 droplets on hit (Aftershower). */
  aftershower: boolean;
  /** Drops put out soot balls they touch (Quench). */
  quench: boolean;
  /** Enemy shots near the cloud are this much slower (Haze: 0.75), and the range in field units. */
  haze: number;
  /** Enemies explode on death (Heat Storm), and the speed factor of enemy shots. */
  explode: boolean;
  enemyShotSpeed: number;
  /** Element cards: statuses the hits cause, and the chance per hit that a spark jumps on (Charged). */
  wet: boolean;
  chill: boolean;
  gust: boolean;
  sparkChance: number;
}

/** Wolkenbruch (the rain cloud's special, plan 01 §5): a full charge takes this long on its own. */
export const SPECIAL_CHARGE_TIME = 25;
/**
 * Clouds whose special charges slower than the others: a full charge takes this many times as long, also by kills.
 * Gust cloud 1.125 since 2026-12-10: testers found its Hurricane ready too often.
 */
export const SLOW_CHARGE: Partial<Record<AvatarId, number>> = { gustCloud: 1.125 };
export const chargeSlowdown = (avatar: AvatarId) => SLOW_CHARGE[avatar] ?? 1;
/**
 * Thundercell's bolt: seconds between bolts relative to the drop rhythm, damage, and base jumps. 2.5 since 2026-12-10
 * (2.2 since 2026-12-09, before 2): its bolts never miss and need no aim; testers on several devices found it too strong.
 */
export const BOLT_INTERVAL_FACTOR = 2.5;
/** Bolt damage as a multiple of the drop damage. */
export const BOLT_DAMAGE = 1.33;
export const BASE_CHAIN_JUMPS = 2;
/** Chain Reaction: extra jumps per level; 1 since 2026-12-10 (was 2: at level 3 a bolt hit nine targets). */
export const CHAIN_REACTION_JUMPS = 1;
export const SPECIAL_BASE_DURATION = 4;
/** During Wolkenbruch the cloud fires this much faster and with this many extra drops. */
export const SPECIAL_FIRE_FACTOR = 2.5;
export const SPECIAL_EXTRA_DROPS = 2;

/** Each extra drop of a volley adds only this much of a drop's damage: a wider front hits more, it does not multiply the damage. */
export const EXTRA_DROP_VALUE = 0.25;
/** Damage share of each drop in a volley of `n`, so the whole volley deals 1 + 0.25 × (n − 1) drops' worth. */
export const dropShare = (n: number) => (1 + EXTRA_DROP_VALUE * (n - 1)) / n;

/**
 * Drops of the rain cloud's volley without cards: 2 since 2026-12-09 (playtest: 62 % of its drops missed, while the
 * thundercell's bolts never miss). Like a free Broad Front: a wider front, the volley worth 1.25 drops.
 */
export const RAIN_BASE_DROPS = 2;
/** Base drops of a volley for this avatar (the hail cloud's stones and Drizzle Veil keep one). */
export const baseDrops = (avatar: AvatarId) => (avatar === 'rainCloud' ? RAIN_BASE_DROPS : 1);

/** Derive all numbers from the owned cards; the formulas follow plan 02. */
export function computeStats(levels: Levels, base = 1): Stats {
  const L = (id: CardId) => levels[id] ?? 0;
  const hitbox = BASE_HITBOX * 0.85 ** L('compact') * 1.25 ** L('stormFront');
  const dropRadius = BASE_DROP_RADIUS * (1 + 0.15 * L('fatDrops'));
  const drops = base + L('broadFront') + 2 * L('spray');
  const dropSpacing = drops > 1 ? DROP_SPACING : 0;
  const front = (drops - 1) * dropSpacing + 2 * dropRadius;
  return {
    fireInterval: BASE_FIRE_INTERVAL / (1 + 0.2 * L('heavyRain')) / (L('endlessRain') > 0 ? 3 : 1),
    damage: BASE_DAMAGE * (1 + 0.25 * L('fatDrops')) * (1 + 0.1 * L('downdraft')) * (1 + 0.5 * L('stormFront')) * dropShare(drops),
    dropRadius,
    dropSpeed: BASE_DROP_SPEED * (1 + 0.3 * L('downdraft')),
    pierce: L('soakedThrough'),
    hitbox,
    move: 1 + 0.15 * L('updraft'),
    drops,
    dropSpacing,
    shelfWidth: Math.max(CLOUD_WIDTH * cloudScale(hitbox) * SHELF_MIN_FACTOR, front + 2 * SHELF_MARGIN),
    chargeRate: 1 + 0.25 * L('humidAir'),
    killCharge: 0.03 * L('staticBuildup'),
    chainJumps: BASE_CHAIN_JUMPS + CHAIN_REACTION_JUMPS * L('chainReaction'),
    jumpKeep: L('flashover') > 0 ? 1 : 0.5,
    stun: L('thunderclap'),
    wet: L('wetness') > 0,
    chill: L('chilled') > 0,
    gust: L('gusts') > 0,
    sparkChance: 0.25 * L('charged'),
    specialDuration: SPECIAL_BASE_DURATION * (1 + 0.5 * L('downpour')),
    specialCharges: L('endlessRain') > 0 ? 0 : 1 + L('secondCell'),
    afterglow: 3 * L('afterglow'),
    puddles: L('puddles') > 0,
    aftershower: L('aftershower') > 0,
    quench: L('quench') > 0,
    haze: L('haze') > 0 ? 0.75 : 1,
    explode: L('heatStorm') > 0,
    enemyShotSpeed: L('heatStorm') > 0 ? 1.15 : 1,
  };
}

/** The cloud is drawn in proportion to its hitbox (a third of the texture at normal size): Compact shrinks it, Storm Front enlarges it. */
export function cloudScale(hitbox: number): number {
  return (CLOUD_DRAW_SCALE * hitbox) / BASE_HITBOX;
}

/** At most 2 extra projectile types per run, a third with Weather Front (plan 02 §2). */
export function projectileSlots(levels: Levels): { used: number; max: number } {
  return { used: CARDS.filter((c) => c.projectile && (levels[c.id] ?? 0) > 0).length, max: 2 + (levels.weatherFront ?? 0) };
}

export type SynergyId = 'thundershower' | 'sunshower' | 'hailstorm' | 'freezingRain' | 'snowstorm' | 'rainSwirl' | 'fireBrigade' | 'highVoltage' | 'cyclone';

/** The cloud fires bolts: the thundercell's base weapon, or Heat Lightning. */
const hasBolts = (levels: Levels, avatar: AvatarId) => avatar === 'thundercell' || (levels.heatLightning ?? 0) > 0;
const has = (levels: Levels, id: CardId) => (levels[id] ?? 0) > 0;

/** Synergies of plan 02 §5: the named bonus is active as soon as both parts are owned. */
export const SYNERGIES: Record<SynergyId, (levels: Levels, avatar: AvatarId) => boolean> = {
  thundershower: (l, a) => hasDrops(l, a) && hasBolts(l, a),
  sunshower: (l, a) => hasDrops(l, a) && has(l, 'sunBehind'),
  hailstorm: (l, a) => (has(l, 'hailShower') || a === 'hailCloud') && hasBolts(l, a),
  freezingRain: (l) => has(l, 'snowFlurry') && has(l, 'chilled'),
  snowstorm: (l) => has(l, 'snowFlurry') && has(l, 'whirlwind'),
  rainSwirl: (l, a) => hasDrops(l, a) && has(l, 'whirlwind'),
  // the swirl cloud's rings catch the snowflakes (plan 06 §8)
  cyclone: (l, a) => a === 'swirlCloud' && has(l, 'snowFlurry'),
  fireBrigade: (l) => has(l, 'quench') && has(l, 'soakedThrough'),
  highVoltage: (l) => has(l, 'charged') && has(l, 'chainReaction'),
};

/** The synergies that taking card `id` would newly complete (the offer marks them, plan 02 §1). */
export function newSynergies(levels: Levels, id: CardId, avatar: AvatarId): SynergyId[] {
  const after = takeCard(levels, id);
  return (Object.keys(SYNERGIES) as SynergyId[]).filter((s) => !SYNERGIES[s](levels, avatar) && SYNERGIES[s](after, avatar));
}

/**
 * Rarity weights 70 / 25 / 5, shifting a little towards rare in later sections (plan 02 §1).
 * They are weights per rarity, not per card: a pool with many rare cards still offers about 5 % epics.
 */
export function rarityWeights(section = 1): Record<Rarity, number> {
  const shift = 3 * (Math.min(Math.max(section, 1), 5) - 1);
  return { common: 70 - shift, rare: 25 + shift, epic: 5 };
}

const RANK: Record<Rarity, number> = { common: 0, rare: 1, epic: 2 };

/**
 * Offer `count` different cards, weighted by rarity (see rarityWeights), never cards at their maximum.
 * `guarantee`: at least one offered card has this rarity or better (rare after an elite, epic
 * before the boss), as far as the pool has one. `random` returns a number in [0, 1). `exclude`: cards already on offer
 * (the shop's locked ones).
 */
export function offerCards(levels: Levels, random: () => number = Math.random, count = 3, guarantee?: Rarity, avatar: AvatarId = 'rainCloud', section = 1, campaign: CampaignId = 'city', exclude: CardId[] = []): CardDef[] {
  const WEIGHTS = rarityWeights(section);
  const slots = projectileSlots(levels);
  // once the slots are full, only level-ups of the owned projectile types are offered
  const pool = CARDS.filter(
    (c) => (levels[c.id] ?? 0) < c.max && !exclude.includes(c.id) && !CAMPAIGN_DEFS[campaign].excluded.includes(c.id) && (!c.avatar || [c.avatar].flat().includes(avatar)) && ![c.not].flat().includes(avatar) && !(c.projectile && slots.used >= slots.max && !(levels[c.id] ?? 0)) && (!c.requires || c.requires(levels, avatar)),
  );
  const picked: CardDef[] = [];
  while (picked.length < count && pool.length > 0) {
    // roll the rarity first (only among rarities the pool still has), then a card of that rarity
    const rarities = (['common', 'rare', 'epic'] as Rarity[]).filter((r) => pool.some((c) => c.rarity === r));
    let roll = random() * rarities.reduce((sum, r) => sum + WEIGHTS[r], 0);
    const rarity = rarities.find((r) => (roll -= WEIGHTS[r]) < 0) ?? rarities[rarities.length - 1];
    const same = pool.filter((c) => c.rarity === rarity);
    const card = same[Math.min(same.length - 1, Math.floor(random() * same.length))];
    pool.splice(pool.indexOf(card), 1);
    picked.push(card);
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
