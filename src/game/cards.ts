/** Upgrade cards of plan 02 §4 for the rain cloud and the thundercell. */
export type CardId = 'heavyRain' | 'closeCall' | 'lowPass' | 'overvoltage' | 'bounty' | 'fatDrops' | 'downdraft' | 'broadFront' | 'soakedThrough' | 'aftershower' | 'compact' | 'cloudCover' | 'quench' | 'haze' | 'spray' | 'stormFront' | 'endlessRain' | 'heatStorm' | 'humidAir' | 'staticBuildup' | 'afterglow' | 'secondCell' | 'downpour' | 'chainReaction' | 'flashover' | 'thunderclap' | 'wetness' | 'charged' | 'chilled' | 'gusts' | 'heatLightning' | 'snowFlurry' | 'sunBehind' | 'hailShower' | 'icePellets' | 'acidShower' | 'dryShower' | 'swirlRing' | 'windGust' | 'lightCurtain' | 'bloodFlakes' | 'rustShower' | 'pouchPour' | 'whirlwind' | 'drizzleVeil' | 'weatherFront' | 'refraction' | 'spectrum' | 'afterimage' | 'graupel' | 'iceCore' | 'whiteout' | 'whirlpool' | 'seaSpray' | 'stormEye' | 'downburst' | 'slipstream' | 'galeWarning' | 'corona' | 'stardust' | 'magnetStorm' | 'lightningRod' | 'glare' | 'catchRing' | 'stormLow' | 'lightVeil' | 'touchdown' | 'inertia' | 'wallCloud' | 'thermal' | 'boilingPoint' | 'coldBlood' | 'deepScour' | 'shatter' | 'moistBelow' | 'coldPool' | 'denseVeil' | 'evapCooling' | 'wideDrops' | 'concentrate' | 'corrode' | 'acidSplash' | 'wideRust' | 'deepRust' | 'rustThrough' | 'rustSplash' | 'heavyPouches' | 'suction' | 'washout' | 'bulging' | 'overDamage' | 'overRate' | 'overCharge' | 'overCoins' | 'bellwether' | 'tightFlock' | 'widePasture' | 'ballOfWool';
/** Retired card ids that may still stand in saved runs (Puddles became Downpour level 2 on 2026-12-10; Updraft gave way to Cloud Cover on 2026-12-11). */
export const RETIRED_CARDS = ['puddles', 'updraft'] as const;
export type RetiredCard = (typeof RETIRED_CARDS)[number];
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
  /** Adds a further projectile type; the number of those is limited (plan 02 §2). */
  projectile?: true;
  /** Only offered while this holds (e.g. Quench needs drops, special cards need a special). */
  requires?: (levels: Levels, avatar: AvatarId) => boolean;
  /** Überladung (plan 13): only offered in the world tour once nothing else can be offered; stacks without a cap. */
  overcharge?: true;
}

/** The cloud fires drops: the rain cloud's base weapon, or Drizzle Veil on the thundercell. */
export const hasDrops = (levels: Levels, avatar: AvatarId) => avatar === 'rainCloud' || (levels.drizzleVeil ?? 0) > 0;
/** Endless Rain takes the special away, so cards for the special are no longer offered. */
const hasSpecial = (levels: Levels) => !levels.endlessRain;

/** Überladung's steps of plan 13 (+8 % damage, +5 % rate, +6 % charge, +5 % coins); in runs `RUN_POOL` applies (plan 16). */
export const OVER = { damage: 0.08, rate: 0.05, charge: 0.06, coins: 0.05 };
/**
 * Überladung's cap (owner, 2026-12-21, plan 16): five levels per card. It had none, and in the world tour its steps
 * multiplied on top of a complete build; Glanz (coins for more coins) is no longer offered.
 */
export const OVER_MAX = 5;

export const CARDS: CardDef[] = [
  { id: 'heavyRain', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'fatDrops', category: 'weapon', rarity: 'common', max: 3 },
  { id: 'downdraft', category: 'weapon', rarity: 'common', max: 2 },
  { id: 'broadFront', avatar: 'hailCloud', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'soakedThrough', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 2 },
  { id: 'aftershower', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 1 },
  { id: 'compact', category: 'control', rarity: 'common', max: 2 },
  // Cloud Cover replaced Updraft on 2026-12-11 (testers found a more direct cloud next to useless)
  { id: 'cloudCover', category: 'control', rarity: 'rare', max: 1 },
  // Quench is a tank since 2026-12-11: stackable and rare (was epic and put out every soot ball a drop touched)
  { id: 'quench', category: 'control', rarity: 'rare', max: 3, requires: hasDrops },
  { id: 'haze', category: 'control', rarity: 'rare', max: 1 },
  { id: 'spray', avatar: 'rainCloud', category: 'weapon', rarity: 'rare', max: 3 },
  { id: 'humidAir', category: 'special', rarity: 'common', max: 3, requires: hasSpecial },
  { id: 'staticBuildup', category: 'special', rarity: 'common', max: 2, requires: hasSpecial },
  { id: 'afterglow', category: 'special', rarity: 'common', max: 1, requires: hasSpecial },
  { id: 'secondCell', category: 'special', rarity: 'rare', max: 1, requires: hasSpecial },
  // Downpour level 2 is the former Puddles card (2026-12-10)
  { id: 'downpour', category: 'special', rarity: 'rare', max: 2, avatar: 'rainCloud', requires: hasSpecial },
  { id: 'chainReaction', category: 'weapon', rarity: 'common', max: 3, avatar: 'thundercell' },
  { id: 'flashover', category: 'weapon', rarity: 'rare', max: 1, avatar: 'thundercell' },
  { id: 'thunderclap', category: 'special', rarity: 'rare', max: 1, avatar: 'thundercell', requires: hasSpecial },
  { id: 'wetness', category: 'element', rarity: 'common', max: 1 },
  { id: 'charged', category: 'element', rarity: 'common', max: 2 },
  { id: 'chilled', category: 'element', rarity: 'rare', max: 1 },
  { id: 'gusts', category: 'element', rarity: 'rare', max: 1 },
  { id: 'heatLightning', category: 'projectile', rarity: 'rare', max: 3, projectile: true },
  { id: 'snowFlurry', category: 'projectile', rarity: 'rare', max: 3, projectile: true },
  // No card is barred for a cloud since 2026-12-10: every projectile card pairs with some base weapon (synergies)
  { id: 'sunBehind', category: 'projectile', rarity: 'rare', max: 3, projectile: true },
  // the hail cloud fires hail already: there Hail Shower gives way to Eisregen, its own projectile card (owner, 2026-12-23)
  { id: 'hailShower', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'hailCloud' },
  { id: 'icePellets', category: 'projectile', rarity: 'rare', max: 3, projectile: true, avatar: 'hailCloud' },
  // the tornado cloud cannot take Whirlwind: it would be a second vortex (plan 10 §4)
  { id: 'whirlwind', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'tornadoCloud' },
  // The newer clouds' attacks as extras (owner, 2026-12-27; plan 02 §4): not for the cloud that has the attack itself
  { id: 'acidShower', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'acidCloud' },
  { id: 'dryShower', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'virgaCloud' },
  // Every base attack as an extra (owner, 2026-12-30; plan 26 §2)
  { id: 'swirlRing', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'swirlCloud' },
  { id: 'windGust', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'gustCloud' },
  { id: 'lightCurtain', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'auroraCloud' },
  { id: 'bloodFlakes', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'bloodSnowCloud' },
  { id: 'rustShower', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'rustCloud' },
  { id: 'pouchPour', category: 'projectile', rarity: 'rare', max: 3, projectile: true, requires: (_levels, avatar) => avatar !== 'mammatusCloud' },
  { id: 'drizzleVeil', category: 'projectile', rarity: 'common', max: 3, projectile: true },
  // Weather Front only once every slot is taken (2026-12-11): before, it was offered when it could not help yet
  { id: 'weatherFront', category: 'risk', rarity: 'rare', max: 1, requires: (levels, avatar) => projectileSlots(levels, avatar).used >= projectileBase(avatar) },
  { id: 'stormFront', category: 'risk', rarity: 'epic', max: 1 },
  // not for the Mammatuswolke: its special is its only attack (plan 24)
  { id: 'endlessRain', category: 'risk', rarity: 'epic', max: 1, requires: (levels, avatar) => avatar !== 'mammatusCloud' && !levels.overvoltage },
  { id: 'heatStorm', category: 'risk', rarity: 'rare', max: 1 },
  // Risk that lies in how one plays (plan 25): #74 to #77. Bounty is left out where no waves follow (ShopContext.barred)
  { id: 'closeCall', category: 'risk', rarity: 'epic', max: 1 },
  { id: 'lowPass', category: 'risk', rarity: 'epic', max: 1 },
  { id: 'overvoltage', category: 'risk', rarity: 'rare', max: 1, requires: (levels, avatar) => avatar !== 'mammatusCloud' && hasSpecial(levels) },
  { id: 'bounty', category: 'risk', rarity: 'rare', max: 1 },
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
  // One control or special card more for the clouds with three own cards (2026-12-10)
  { id: 'lightningRod', category: 'control', rarity: 'rare', max: 1, avatar: 'thundercell' },
  { id: 'glare', category: 'control', rarity: 'rare', max: 1, avatar: 'rainbowCloud' },
  { id: 'catchRing', category: 'control', rarity: 'rare', max: 3, avatar: 'swirlCloud' },
  { id: 'stormLow', category: 'special', rarity: 'rare', max: 1, avatar: 'gustCloud', requires: hasSpecial },
  { id: 'lightVeil', category: 'weapon', rarity: 'rare', max: 1, avatar: 'auroraCloud' },
  // Tornado cloud (plan 10 §5): the avatar cards #50 to #53, all about standing still longer
  { id: 'touchdown', category: 'weapon', rarity: 'common', max: 2, avatar: 'tornadoCloud' },
  { id: 'inertia', category: 'control', rarity: 'rare', max: 1, avatar: 'tornadoCloud' },
  { id: 'wallCloud', category: 'control', rarity: 'rare', max: 1, avatar: 'tornadoCloud' },
  { id: 'thermal', category: 'control', rarity: 'common', max: 2, avatar: 'tornadoCloud' },
  // Blutschnee (plan 18 §5): the avatar cards #54 to #57, all about rage and scour
  { id: 'boilingPoint', category: 'weapon', rarity: 'common', max: 2, avatar: 'bloodSnowCloud' },
  { id: 'coldBlood', category: 'weapon', rarity: 'rare', max: 1, avatar: 'bloodSnowCloud' },
  { id: 'deepScour', category: 'weapon', rarity: 'common', max: 2, avatar: 'bloodSnowCloud' },
  { id: 'shatter', category: 'weapon', rarity: 'rare', max: 1, avatar: 'bloodSnowCloud' },
  // Virga (plan 19 §5): #58 to #61
  { id: 'moistBelow', category: 'weapon', rarity: 'common', max: 2, avatar: 'virgaCloud' },
  { id: 'coldPool', category: 'control', rarity: 'rare', max: 1, avatar: 'virgaCloud' },
  { id: 'denseVeil', category: 'weapon', rarity: 'common', max: 2, avatar: 'virgaCloud' },
  { id: 'evapCooling', category: 'special', rarity: 'rare', max: 1, avatar: 'virgaCloud', requires: hasSpecial },
  // Säurewolke (plan 20 §5): #62 to #65
  { id: 'wideDrops', category: 'control', rarity: 'common', max: 1, avatar: 'acidCloud' },
  { id: 'concentrate', category: 'weapon', rarity: 'common', max: 2, avatar: 'acidCloud' },
  { id: 'corrode', category: 'control', rarity: 'rare', max: 1, avatar: 'acidCloud' },
  { id: 'acidSplash', category: 'weapon', rarity: 'rare', max: 1, avatar: 'acidCloud' },
  // Rostwolke (plan 21 §5): #66 to #69
  { id: 'wideRust', category: 'control', rarity: 'common', max: 1, avatar: 'rustCloud' },
  { id: 'deepRust', category: 'weapon', rarity: 'common', max: 2, avatar: 'rustCloud' },
  { id: 'rustThrough', category: 'control', rarity: 'rare', max: 1, avatar: 'rustCloud' },
  { id: 'rustSplash', category: 'weapon', rarity: 'rare', max: 1, avatar: 'rustCloud' },
  // Mammatuswolke (plan 24 §5): #70 to #73
  { id: 'heavyPouches', category: 'weapon', rarity: 'common', max: 2, avatar: 'mammatusCloud' },
  { id: 'suction', category: 'control', rarity: 'common', max: 2, avatar: 'mammatusCloud' },
  { id: 'washout', category: 'control', rarity: 'rare', max: 1, avatar: 'mammatusCloud' },
  { id: 'bulging', category: 'weapon', rarity: 'rare', max: 1, avatar: 'mammatusCloud' },
  // Schäfchenwolke (plan 26 §4): #84 to #87
  { id: 'bellwether', category: 'weapon', rarity: 'rare', max: 1, avatar: 'flockCloud' },
  { id: 'tightFlock', category: 'weapon', rarity: 'common', max: 2, avatar: 'flockCloud' },
  { id: 'widePasture', category: 'control', rarity: 'common', max: 1, avatar: 'flockCloud' },
  { id: 'ballOfWool', category: 'control', rarity: 'rare', max: 1, avatar: 'flockCloud' },
  // Überladung (plan 13, world tour): once every card the shop could offer is at its last level; no cap, 25 % dearer each
  { id: 'overDamage', category: 'weapon', rarity: 'epic', max: OVER_MAX, overcharge: true },
  { id: 'overRate', category: 'weapon', rarity: 'epic', max: OVER_MAX, overcharge: true },
  { id: 'overCharge', category: 'special', rarity: 'epic', max: OVER_MAX, overcharge: true, requires: hasSpecial },
  // Glanz: no longer offered (plan 16); old checkpoints refund it (validateRun)
  { id: 'overCoins', category: 'control', rarity: 'epic', max: 0, overcharge: true },
];
/** The cards of the campaigns' catalogue (without Überladung). */
export const CATALOGUE = CARDS.filter((c) => !c.overcharge);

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
  /** Cloud Cover: a shell takes one hit and builds up again after COVER_TIME s. */
  cover: boolean;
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
  /** Wolkenbruch drops make enemies wet (Downpour level 2). */
  puddles: boolean;
  /** Every 2nd base volley splits into 3 droplets on hit (Aftershower). */
  aftershower: boolean;
  /** Quench: soot balls the tank holds (0 = no Quench) and seconds to refill one. */
  quench: number;
  quenchRefill: number;
  /** Catch Ring (swirl cloud): charges of its tank and seconds per charge (0 = no Catch Ring); same levels as Quench. */
  catchTank: number;
  catchRefill: number;
  /** Rückenwind: the most momentum steps a target can carry (0 = no momentum). */
  momentum: number;
  /** Weather Front: extra projectiles fire this much more often. */
  extraRate: number;
  /** Enemy shots near the cloud are this much slower (Haze: 0.75), and the range in field units. */
  haze: number;
  /** Enemies explode on death (Heat Storm), and the speed factor of enemy shots. */
  explode: boolean;
  enemyShotSpeed: number;
  /** The factor of the pool the risk cards' damage adds to (plan 25): Storm Front, in the run modes every damage card. */
  damagePool: number;
  /** The factor of the damage cards alone, without the volley's share per drop (Heat Storm's explosion grows with it). */
  damageCards: number;
  /** Überladung: coins are worth this much (×). */
  coinValue: number;
  /** Element cards: statuses the hits cause, and the chance per hit that a spark jumps on (Charged). */
  wet: boolean;
  chill: boolean;
  gust: boolean;
  sparkChance: number;
  /** Charged: a spark carries this share of the hit (1; 0.5 in the run modes). */
  sparkShare: number;
  /** The run modes' rules (plan 16): bonus pools instead of factors, and only a bolt's first hit sets off a spark. */
  run: boolean;
}

/** Wolkenbruch (the rain cloud's special, plan 01 §5): a full charge takes this long on its own. */
export const SPECIAL_CHARGE_TIME = 25;
/**
 * Clouds whose special charges slower than the others: a full charge takes this many times as long, also by kills.
 * Gust cloud 1.125 since 2026-12-10: testers found its Hurricane ready too often.
 */
export const SLOW_CHARGE: Partial<Record<AvatarId, number>> = { gustCloud: 1.125 };
/** The special's charge a new run starts with: the Mammatuswolke has no other attack, so one pouch is full (plan 24). */
export const startCharge = (avatar: AvatarId) => (avatar === 'mammatusCloud' ? 1 : 0);
export const chargeSlowdown = (avatar: AvatarId) => SLOW_CHARGE[avatar] ?? 1;
/**
 * Thundercell's bolt: seconds between bolts relative to the drop rhythm, damage, and base jumps. 2.5 since 2026-12-10
 * (2.2 since 2026-12-09, before 2): its bolts never miss and need no aim; testers on several devices found it too strong.
 */
export const BOLT_INTERVAL_FACTOR = 2.5;
/** Bolt damage as a multiple of the drop damage; 1.6 since 2026-12-29 (was 1.33: on "Extrem" it was overrun in the first waves). */
export const BOLT_DAMAGE = 1.6;
/** 1 since 2026-12-11 (was 2): a bolt hit three targets from the start; testers found the thundercell too strong. */
export const BASE_CHAIN_JUMPS = 1;
/** Chain Reaction: extra jumps per level; 1 since 2026-12-10 (was 2: at level 3 a bolt hit nine targets). */
export const CHAIN_REACTION_JUMPS = 1;
export const SPECIAL_BASE_DURATION = 4;
/** Cloud Cover: seconds the shell takes to build up again after it took a hit, and the grace after the hit. */
export const COVER_TIME = 30;
export const COVER_GRACE = 1;
/** Wucht: damage per level; a pure damage card since 2026-12-11 (was +20 % damage and 10 % larger shots). */
export const FAT_DROPS_DAMAGE = 0.25;
/** Sturmfront: damage, the same in the campaigns (a factor) and the run modes (in the pool); 0.6 since 2026-12-28 (was 0.5, runs 0.3). */
export const STORM_FRONT_DAMAGE = 0.6;
/** Close Call (plan 25): damage per near miss, how many add up, the seconds they last after the last one, and the reach. */
export const CLOSE_CALL = { step: 0.05, max: 10, time: 3, reach: 26 };
/** Low Pass (plan 25): more damage to what the circle around the cloud touches, less to everything beyond it. */
export const LOW_PASS = { reach: 170, near: 0.6, far: -0.1 };
/** Overvoltage (plan 25): charge rate; a full special left unused for `hold` s blows, and the cloud cannot attack for `short` s. */
export const OVERVOLTAGE = { charge: 0.6, hold: 6, short: 2 };
/** Quench's tank per level: soot balls it holds and seconds to refill one (2026-12-11). */
/**
 * Rückenwind (Schwung, 2026-12-12): every hit on the same target adds `MOMENTUM_STEP` damage to the next hits on it,
 * up to `MOMENTUM_CAP[level]` steps (+50 % / +80 %). At most one step every `MOMENTUM_EVERY` s, so beams, rings and
 * curtains that hit every frame build up no faster than a quick volley; a target not hit for `MOMENTUM_DECAY` s
 * starts again from nothing.
 */
export const MOMENTUM_STEP = 0.05;
export const MOMENTUM_CAP = [0, 10, 16];
export const MOMENTUM_EVERY = 0.1;
export const MOMENTUM_DECAY = 1;
export const QUENCH_TANK = [0, 1, 2, 2];
export const QUENCH_REFILL = [0, 4, 3, 2];
/** Weather Front: extra projectiles fire 20 % more often besides the third slot (2026-12-11). */
export const WEATHER_FRONT_RATE = 1.2;
/** Endless Low: fire rate factor; ×2 since 2026-12-11 (was ×3: three times the damage for 60 coins outdid three levels of High Pressure). */
export const ENDLESS_LOW_RATE = 2;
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
/**
 * Hailstones of the hail cloud's volley without cards: 2 since 2026-12-14 (owner: it felt too weak). Like the rain
 * cloud's second drop it makes up for human aim, so the bots measure it with one (botReference).
 */
export const HAIL_BASE_STONES = 2;
/** Base drops of a volley for this avatar (Drizzle Veil keeps one). */
export const baseDrops = (avatar: AvatarId) => (avatar === 'rainCloud' ? RAIN_BASE_DROPS : avatar === 'hailCloud' ? HAIL_BASE_STONES : 1);

/**
 * The run modes' bonus pools (owner, 2026-12-21, plan 16): in the world tour and the boss rush the damage, fire-rate
 * and charge cards add up in one pool each instead of multiplying – five damage cards make +100 %, not ×3. In the
 * campaigns a full build never came near the product of all factors; over 28 shops it reached ×15 to ×20.
 */
export const RUN_POOL = {
  /** Wucht per level, Sturmfront, Überladung: Wucht per level. */
  damage: { fatDrops: 0.15, stormFront: STORM_FRONT_DAMAGE, overDamage: 0.04 },
  /** Hochdruck per level, Dauertief, Überladung: Takt per level. */
  rate: { heavyRain: 0.15, endlessRain: 0.6, overRate: 0.03 },
  /** Schwüle per level, Überladung: Spannung per level. */
  charge: { humidAir: 0.15, overvoltage: OVERVOLTAGE.charge, overCharge: 0.05 },
};
/** Run modes: Rückenwind's momentum cap (+30 % / +50 %), Überschlag's share kept per jump, a spark's share of its hit. */
export const RUN_MOMENTUM_CAP = [0, 6, 10];
export const RUN_FLASHOVER = 0.75;
export const RUN_SPARK = 0.5;
const pool = (levels: Levels, table: Partial<Record<CardId, number>>) => 1 + Object.entries(table).reduce((sum, [id, v]) => sum + (levels[id as CardId] ?? 0) * (v ?? 0), 0);

/** Derive all numbers from the owned cards; the formulas follow plan 02, in the run modes plan 16 (`run`). */
export function computeStats(levels: Levels, base = 1, run = false): Stats {
  const L = (id: CardId) => levels[id] ?? 0;
  const hitbox = BASE_HITBOX * 0.85 ** L('compact') * 1.25 ** L('stormFront');
  const dropRadius = BASE_DROP_RADIUS;
  const drops = base + L('broadFront') + 2 * L('spray');
  const dropSpacing = drops > 1 ? DROP_SPACING : 0;
  const front = (drops - 1) * dropSpacing + 2 * dropRadius;
  const damageCards = run ? pool(levels, RUN_POOL.damage) : (1 + FAT_DROPS_DAMAGE * L('fatDrops')) * (1 + STORM_FRONT_DAMAGE * L('stormFront')) * (1 + OVER.damage) ** L('overDamage');
  return {
    fireInterval: run ? BASE_FIRE_INTERVAL / pool(levels, RUN_POOL.rate) : BASE_FIRE_INTERVAL / (1 + 0.2 * L('heavyRain')) / (L('endlessRain') > 0 ? ENDLESS_LOW_RATE : 1) / (1 + OVER.rate) ** L('overRate'),
    damage: BASE_DAMAGE * dropShare(drops) * damageCards,
    damageCards,
    damagePool: run ? damageCards : 1 + STORM_FRONT_DAMAGE * L('stormFront'),
    dropRadius,
    dropSpeed: BASE_DROP_SPEED,
    pierce: L('soakedThrough'),
    hitbox,
    move: 1,
    cover: L('cloudCover') > 0,
    drops,
    dropSpacing,
    shelfWidth: Math.max(CLOUD_WIDTH * cloudScale(hitbox) * SHELF_MIN_FACTOR, front + 2 * SHELF_MARGIN),
    chargeRate: run ? pool(levels, RUN_POOL.charge) : (1 + 0.25 * L('humidAir')) * (1 + OVERVOLTAGE.charge * L('overvoltage')) * (1 + OVER.charge) ** L('overCharge'),
    killCharge: 0.03 * L('staticBuildup'),
    chainJumps: BASE_CHAIN_JUMPS + CHAIN_REACTION_JUMPS * L('chainReaction'),
    jumpKeep: L('flashover') > 0 ? (run ? RUN_FLASHOVER : 1) : 0.5,
    stun: L('thunderclap'),
    wet: L('wetness') > 0,
    chill: L('chilled') > 0,
    gust: L('gusts') > 0,
    sparkChance: 0.25 * L('charged'),
    specialDuration: SPECIAL_BASE_DURATION * (L('downpour') > 0 ? 1.5 : 1) * (L('stormLow') > 0 ? 1.3 : 1),
    specialCharges: L('endlessRain') > 0 ? 0 : 1 + L('secondCell'),
    afterglow: 3 * L('afterglow'),
    puddles: L('downpour') >= 2,
    aftershower: L('aftershower') > 0,
    quench: QUENCH_TANK[L('quench')],
    quenchRefill: QUENCH_REFILL[L('quench')],
    momentum: (run ? RUN_MOMENTUM_CAP : MOMENTUM_CAP)[L('downdraft')],
    catchTank: QUENCH_TANK[L('catchRing')],
    catchRefill: QUENCH_REFILL[L('catchRing')],
    extraRate: L('weatherFront') > 0 ? WEATHER_FRONT_RATE : 1,
    haze: L('haze') > 0 ? 0.75 : 1,
    explode: L('heatStorm') > 0,
    enemyShotSpeed: L('heatStorm') > 0 ? 1.15 : 1,
    coinValue: run ? 1 : (1 + OVER.coins) ** L('overCoins'),
    sparkShare: run ? RUN_SPARK : 1,
    run,
  };
}

/** The cloud is drawn in proportion to its hitbox (a third of the texture at normal size): Compact shrinks it, Storm Front enlarges it. */
export function cloudScale(hitbox: number): number {
  return (CLOUD_DRAW_SCALE * hitbox) / BASE_HITBOX;
}

/** Extra projectile types a cloud carries: 2 (plan 02 §2), the Schäfchenwolke 4, since it has nothing else (plan 26 §4). */
export const projectileBase = (avatar: AvatarId) => (avatar === 'flockCloud' ? 4 : 2);
/** At most that many per run, one more with Weather Front. */
export function projectileSlots(levels: Levels, avatar: AvatarId = 'rainCloud'): { used: number; max: number } {
  return { used: CARDS.filter((c) => c.projectile && (levels[c.id] ?? 0) > 0).length, max: projectileBase(avatar) + (levels.weatherFront ?? 0) };
}

/** Extras the Schäfchenwolke picks before its first wave, and how many it can choose from. */
export const START_PICKS = 2;
export const START_OFFER = 4;
/**
 * The extras the Schäfchenwolke started with: the first two of the build. They are its base attack, so they take no card place
 * and cannot be sold. A build keeps its cards in the order they were taken (also in a saved run), and these two never leave it.
 */
export const starters = (levels: Levels, avatar: AvatarId): CardId[] =>
  (avatar === 'flockCloud' ? (Object.keys(levels) as CardId[]).filter((id) => (levels[id] ?? 0) > 0 && CARDS.some((c) => c.id === id && c.projectile)).slice(0, START_PICKS) : []);
/** Whether the run still has to open with the pick. */
export const needsStart = (levels: Levels, avatar: AvatarId) => avatar === 'flockCloud' && starters(levels, avatar).length < START_PICKS;
/** Four extras to start with; never the Windhose, which is a shield more than an attack. */
export function startOffer(levels: Levels, random: () => number = Math.random): CardDef[] {
  const pool = cardsFor('flockCloud').filter((c) => c.projectile && c.id !== 'whirlwind' && !(levels[c.id] ?? 0));
  return Array.from({ length: START_OFFER }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

/**
 * Whether the card can still be taken: below its maximum, and a new projectile type only while a slot is free. The shop
 * checks this on every buy, since several cards can be bought from one shop and a locked offer outlasts the shop it
 * was rolled in (2026-12-12).
 */
/** Card places a build uses (plan 16): every catalogue card it owns, at any level; Überladung and the Schäfchenwolke's first two extras take none. */
export const usedSlots = (levels: Levels, avatar: AvatarId = 'rainCloud') => CATALOGUE.filter((c) => (levels[c.id] ?? 0) > 0).length - starters(levels, avatar).length;
/** A new card needs a free card place (the run modes, plan 16; `slots` undefined: no limit, as in the campaigns). */
/** A card's last level; Überladung's cap grows with the tour's laps (`overMax` in modes.ts), Glanz stays gone. */
export const maxLevel = (card: CardDef, overMax = OVER_MAX) => (card.overcharge && card.max > 0 ? overMax : card.max);
const needsPlace = (card: CardDef, levels: Levels, places?: number, avatar?: AvatarId) => places !== undefined && !card.overcharge && !(levels[card.id] ?? 0) && usedSlots(levels, avatar) >= places;

export function canTake(card: CardDef, levels: Levels, places?: number, overMax = OVER_MAX, avatar: AvatarId = 'rainCloud'): boolean {
  const level = levels[card.id] ?? 0;
  if (level >= maxLevel(card, overMax) || needsPlace(card, levels, places, avatar)) return false;
  if (!card.projectile || level > 0) return true;
  const slots = projectileSlots(levels, avatar);
  return slots.used < slots.max;
}

/**
 * Synergies (concept of 2026-12-10): each pairs a cloud's base weapon with one upgrade card, four per cloud.
 * Thundershower and Hailstorm stand twice: the rain cloud with Heat Lightning and the thundercell with Drizzle Veil
 * meet in the same synergy, as do the hail cloud with Heat Lightning and the thundercell with Hail Shower.
 * Four gave way to new pairs on 2026-12-27 (owner; their ids are not used again): Shock, Thunder Gust, Acid Drizzle, Rust Drizzle.
 */
export const SYNERGY_DEFS = {
  freezingRain: [['rainCloud', 'chilled']],
  squall: [['rainCloud', 'gusts']],
  thundershower: [['rainCloud', 'heatLightning'], ['thundercell', 'drizzleVeil']],
  sunshower: [['rainCloud', 'sunBehind']],
  highVoltage: [['thundercell', 'charged']],
  batteryAcid: [['thundercell', 'acidShower']],
  hailstorm: [['thundercell', 'hailShower'], ['hailCloud', 'heatLightning']],
  halo: [['rainbowCloud', 'chilled']],
  arc: [['rainbowCloud', 'charged']],
  doubleRainbow: [['rainbowCloud', 'sunBehind']],
  sprayBow: [['rainbowCloud', 'drizzleVeil']],
  blackIce: [['hailCloud', 'chilled']],
  hailGale: [['hailCloud', 'gusts']],
  hailSwirl: [['hailCloud', 'whirlwind']],
  stormSurge: [['swirlCloud', 'wetness']],
  iceSwirl: [['swirlCloud', 'chilled']],
  snowSwirl: [['swirlCloud', 'snowFlurry']],
  rainSwirl: [['swirlCloud', 'drizzleVeil']],
  drivingRain: [['gustCloud', 'wetness']],
  haboob: [['gustCloud', 'dryShower']],
  snowstorm: [['gustCloud', 'snowFlurry']],
  gustRoller: [['gustCloud', 'whirlwind']],
  auroraSparks: [['auroraCloud', 'charged']],
  polarFrost: [['auroraCloud', 'chilled']],
  solarWind: [['auroraCloud', 'sunBehind']],
  diamondDust: [['auroraCloud', 'snowFlurry']],
  fireWhirl: [['tornadoCloud', 'heatLightning']],
  iceFunnel: [['tornadoCloud', 'chilled']],
  waterFunnel: [['tornadoCloud', 'wetness']],
  snowDevil: [['tornadoCloud', 'snowFlurry']],
  dustThunder: [['bloodSnowCloud', 'charged']],
  sandstorm: [['bloodSnowCloud', 'gusts']],
  frostburn: [['bloodSnowCloud', 'chilled']],
  saharaSnow: [['bloodSnowCloud', 'snowFlurry']],
  dampLayer: [['virgaCloud', 'wetness']],
  coldFront: [['virgaCloud', 'chilled']],
  drizzleStreaks: [['virgaCloud', 'drizzleVeil']],
  katabatic: [['virgaCloud', 'gusts']],
  causticHail: [['acidCloud', 'hailShower']],
  acidChill: [['acidCloud', 'chilled']],
  electrolysis: [['acidCloud', 'charged']],
  acidBath: [['acidCloud', 'wetness']],
  eveningGlow: [['rustCloud', 'sunBehind']],
  rustChill: [['rustCloud', 'chilled']],
  galvanic: [['rustCloud', 'charged']],
  rustBath: [['rustCloud', 'wetness']],
  flashFlood: [['mammatusCloud', 'wetness']],
  icePouches: [['mammatusCloud', 'chilled']],
  discharge: [['mammatusCloud', 'charged']],
  fallWinds: [['mammatusCloud', 'gusts']],
  // With a risk card, a fifth for every cloud (owner, 2026-12-30; plan 25 §5)
  steadyRain: [['rainCloud', 'endlessRain']],
  heatThunder: [['thundercell', 'heatStorm']],
  colourPlay: [['rainbowCloud', 'closeCall']],
  rockfall: [['hailCloud', 'lowPass']],
  suctionSpout: [['swirlCloud', 'overvoltage']],
  groundGust: [['gustCloud', 'lowPass']],
  prominence: [['auroraCloud', 'overvoltage']],
  fireStorm: [['tornadoCloud', 'heatStorm']],
  bloodRush: [['bloodSnowCloud', 'closeCall']],
  cloudBank: [['virgaCloud', 'stormFront']],
  acidVapour: [['acidCloud', 'heatStorm']],
  thermite: [['rustCloud', 'heatStorm']],
  lowPressure: [['mammatusCloud', 'closeCall']],
} satisfies Record<string, [AvatarId, CardId][]>;

/**
 * Synergies between two extra projectiles (owner, 2026-12-30; plan 26 §3a): the 14 types form one ring, each has exactly two partners, on
 * every cloud. On the hail cloud Eisregen stands in for Hail Shower.
 */
export const PAIR_DEFS = {
  showerBolt: ['drizzleVeil', 'heatLightning'],
  flyingSparks: ['heatLightning', 'rustShower'],
  corrosion: ['rustShower', 'acidShower'],
  splinterHail: ['acidShower', 'hailShower'],
  hailGust: ['hailShower', 'windGust'],
  drivingSnow: ['windGust', 'snowFlurry'],
  polarSnow: ['snowFlurry', 'lightCurtain'],
  sunDog: ['lightCurtain', 'sunBehind'],
  rainbowPour: ['sunBehind', 'pouchPour'],
  whirlPour: ['pouchPour', 'swirlRing'],
  twinWhirl: ['swirlRing', 'whirlwind'],
  dustDevil: ['whirlwind', 'dryShower'],
  dustStorm: ['dryShower', 'bloodFlakes'],
  bloodRain: ['bloodFlakes', 'drizzleVeil'],
} satisfies Record<string, [CardId, CardId]>;

export type PairId = keyof typeof PAIR_DEFS;
export type SynergyId = keyof typeof SYNERGY_DEFS | PairId;
export const PAIR_IDS = Object.keys(PAIR_DEFS) as PairId[];
export const SYNERGY_IDS = [...Object.keys(SYNERGY_DEFS), ...PAIR_IDS] as SynergyId[];
export const isPair = (id: SynergyId): id is PairId => id in PAIR_DEFS;

/** The base-weapon / card pairs of a synergy (none for one between two extras). */
export const synergyRecipes = (id: SynergyId): readonly (readonly [AvatarId, CardId])[] => (isPair(id) ? [] : SYNERGY_DEFS[id]);

const owns = (levels: Levels, id: CardId) => (levels[id] ?? 0) > 0 || (id === 'hailShower' && (levels.icePellets ?? 0) > 0);
/** The named bonus is active as soon as the cloud with that base weapon owns the card, or a build owns both extras. */
export const SYNERGIES = Object.fromEntries(
  SYNERGY_IDS.map((id) => [id, isPair(id)
    ? (levels: Levels) => PAIR_DEFS[id].every((c) => owns(levels, c))
    : (levels: Levels, avatar: AvatarId) => synergyRecipes(id).some(([a, c]) => a === avatar && (levels[c] ?? 0) > 0)]),
) as Record<SynergyId, (levels: Levels, avatar: AvatarId) => boolean>;

/** The synergies of a cloud's base weapon, with the card each needs. */
export function synergiesOf(avatar: AvatarId): { id: SynergyId; card: CardId }[] {
  return SYNERGY_IDS.flatMap((id) => synergyRecipes(id).filter(([a]) => a === avatar).map(([, card]) => ({ id, card })));
}

/** Whether a cloud can ever be offered the card (its own attack never comes as an extra). */
const reaches = (id: CardId, avatar: AvatarId) => cardsFor(avatar).some((c) => c.id === id);
/** The synergies between two extras a cloud can reach, with the two cards as it gets them. */
const pairCache = new Map<AvatarId, { id: PairId; cards: [CardId, CardId] }[]>();
export function pairsOf(avatar: AvatarId): { id: PairId; cards: [CardId, CardId] }[] {
  const known = pairCache.get(avatar);
  if (known) return known;
  const pairs = PAIR_IDS.map((id) => ({ id, cards: PAIR_DEFS[id].map((c) => (c === 'hailShower' && avatar === 'hailCloud' ? 'icePellets' : c)) as [CardId, CardId] }))
    .filter(({ cards }) => cards.every((c) => reaches(c, avatar)));
  pairCache.set(avatar, pairs);
  return pairs;
}
/** Everything a cloud's build can combine, as recipes: its base weapon (null) or an extra on the left, a card on the right. */
export interface Recipe { id: SynergyId; left: CardId | null; card: CardId }
export const recipesFor = (avatar: AvatarId): Recipe[] => [
  ...synergiesOf(avatar).map((s) => ({ ...s, left: null })),
  ...pairsOf(avatar).map(({ id, cards }) => ({ id, left: cards[0], card: cards[1] })),
];
/** The recipes a card takes part in on this cloud, with that card on the right. */
export const recipesWith = (id: CardId, avatar: AvatarId): Recipe[] =>
  recipesFor(avatar).filter((r) => r.card === id || r.left === id).map((r) => (r.card === id ? r : { ...r, left: r.card, card: id }));
/** The two partners of an extra projectile, each with the synergy it makes (fewer where the cloud cannot get one). */
export const partnersOf = (id: CardId, avatar: AvatarId): { id: PairId; card: CardId }[] =>
  pairsOf(avatar).filter((p) => p.cards.includes(id)).map((p) => ({ id: p.id, card: p.cards[0] === id ? p.cards[1] : p.cards[0] }));

/** The synergies that taking card `id` would newly complete (the offer marks them, plan 02 §1). */
export function newSynergies(levels: Levels, id: CardId, avatar: AvatarId): SynergyId[] {
  const after = takeCard(levels, id);
  return SYNERGY_IDS.filter((s) => !SYNERGIES[s](levels, avatar) && SYNERGIES[s](after, avatar));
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

/** A build in which every condition on the build itself holds: it has drops, two extra projectiles and its special. */
const OPEN_BUILD: Levels = { drizzleVeil: 1, snowFlurry: 1 };
/** The Schäfchenwolke's, with all four places taken. */
const OPEN_HERD: Levels = { ...OPEN_BUILD, heatLightning: 1, hailShower: 1 };

/** The cards the shop can offer a cloud in some build, for the Weather Guide: not those of its own attack or of other clouds. */
export const cardsFor = (avatar: AvatarId): CardDef[] =>
  CATALOGUE.filter((c) => (!c.avatar || [c.avatar].flat().includes(avatar)) && (!c.requires || c.requires(avatar === 'flockCloud' ? OPEN_HERD : OPEN_BUILD, avatar)));

/** A partner of an owned extra is this many times as likely as any other card of its rarity. */
export const PARTNER_WEIGHT = 3;

/**
 * Offer `count` different cards, weighted by rarity (see rarityWeights), never cards at their maximum.
 * `guarantee`: at least one offered card has this rarity or better (rare after an elite, epic
 * before the boss), as far as the pool has one. `random` returns a number in [0, 1). `exclude`: cards already on offer
 * (the shop's locked ones). Every card may be offered in every campaign (owner, 2026-12-20).
 */
export function offerCards(levels: Levels, random: () => number = Math.random, count = 3, guarantee?: Rarity, avatar: AvatarId = 'rainCloud', section = 1, exclude: CardId[] = [], overcharge = false, places?: number, overMax = OVER_MAX): CardDef[] {
  const WEIGHTS = rarityWeights(section);
  const slots = projectileSlots(levels, avatar);
  // once the slots are full, only level-ups of the owned projectile types are offered; once the card places of a run
  // are full (plan 16), only level-ups of the owned cards
  const fits = (c: CardDef) => (levels[c.id] ?? 0) < maxLevel(c, overMax) && !exclude.includes(c.id) && (!c.avatar || [c.avatar].flat().includes(avatar)) && !(c.projectile && slots.used >= slots.max && !(levels[c.id] ?? 0)) && !needsPlace(c, levels, places, avatar) && (!c.requires || c.requires(levels, avatar));
  let pool = CATALOGUE.filter(fits);
  // the world tour and the boss rush (plans 13, 14): once fewer cards are left than the shop has places to fill,
  // Überladung joins them, so no tile stays empty (owner, 2026-12-20; before, only once every card was at its last level)
  if (overcharge && pool.length < count) pool = [...pool, ...CARDS.filter((c) => c.overcharge && fits(c))];
  if (overcharge && guarantee && pool.every((c) => c.overcharge)) guarantee = undefined;
  const wanted = new Set(CARDS.filter((c) => c.projectile && (levels[c.id] ?? 0) > 0).flatMap((c) => partnersOf(c.id, avatar)).map((p) => p.card).filter((c) => !(levels[c] ?? 0)));
  const picked: CardDef[] = [];
  while (picked.length < count && pool.length > 0) {
    // roll the rarity first (only among rarities the pool still has), then a card of that rarity
    const rarities = (['common', 'rare', 'epic'] as Rarity[]).filter((r) => pool.some((c) => c.rarity === r));
    let roll = random() * rarities.reduce((sum, r) => sum + WEIGHTS[r], 0);
    const rarity = rarities.find((r) => (roll -= WEIGHTS[r]) < 0) ?? rarities[rarities.length - 1];
    const same = pool.filter((c) => c.rarity === rarity);
    // an extra whose partner is in the build comes more often, while a slot is free for it (plan 26 §3a)
    const weights = same.map((c) => (wanted.has(c.id) ? PARTNER_WEIGHT : 1));
    let at = random() * weights.reduce((a, b) => a + b, 0);
    const card = same[Math.max(0, weights.findIndex((v) => (at -= v) < 0))] ?? same[same.length - 1];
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
