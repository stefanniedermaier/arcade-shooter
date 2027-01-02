import type { CampaignId } from './campaigns';
import { DIFFICULTY } from './difficulty';

export type CityEnemyKind = 'smogPuff' | 'sootFlake' | 'exhaustDrone' | 'plasticBag' | 'plasticBottle' | 'smokestack' | 'oilDrop' | 'pipeDrone';
/** Forest (plan 04): the flowers are harmless targets, the rest are the evil ones. */
export type FlowerKind = 'bud' | 'bellflower' | 'dandelion' | 'sunflower';
export type ForestEnemyKind = 'barkBeetle' | 'emberSprite' | 'matchstick' | 'grill' | 'glassShard' | 'emberCone';
/** Mountains (plan 05 §5): soot, warmth and après-ski litter. */
export type MountainEnemyKind = 'blackSnow' | 'snowball' | 'snowballBig' | 'cup' | 'gondola' | 'cabin' | 'cannon' | 'yeti';
/** Ocean (plan 06 §3, §4): trapped animals are harmless targets like flowers, the oil and plastic are the evil ones. */
export type AnimalKind = 'fish' | 'gull' | 'turtle' | 'dolphin';
export type OceanEnemyKind = 'microplastic' | 'oilSlick' | 'jellyBag' | 'toxicDrum' | 'oilRig' | 'plasticIslet';
/** Open-pit mine (plan 07 §5): coal, dust and machines. `conveyor` is a hazard lane, not an enemy. */
export type MineEnemyKind = 'coalLump' | 'beltLump' | 'dustPlume' | 'briquette' | 'dumpTruck' | 'blastCharge' | 'smoulderingSeam' | 'conveyor';
/** Starry night (plan 08 §5): every enemy carries a cold light; the moths are harmless. */
export type NightEnemyKind = 'showDrone' | 'skyLantern' | 'adDrone' | 'flashCamera' | 'skyBeamer' | 'mirrorBall' | 'moth';
/** Prairie (plan 11 §5): monoculture, chemicals and machines; `pellet`s are what a fertiliser sack bursts into, `bale`s what the combine throws. */
export type PrairieEnemyKind = 'chaffSwirl' | 'fertiliserSack' | 'pellet' | 'sprayCan' | 'fieldSprayer' | 'cropDuster' | 'stubbleFire' | 'pivotArm' | 'bale';
/** The mid-bosses between waves 3 and 4 (plan 12), and the parts and minions only they bring. */
export type MidBossKind = 'jamBus' | 'beetleQueen' | 'groomer' | 'ghostNet' | 'megaDrill' | 'laserRig' | 'balePress'
  | 'wreckingBall' | 'emberFox' | 'sootBall' | 'trashKraken' | 'blastMaster' | 'ferrisWheel' | 'scarecrow'
  | 'vice' | 'pitchSpider' | 'grumbleHorn' | 'canCrab' | 'windingTower' | 'neonSnake' | 'seedDrill';
export type MidPartKind = 'jamCar' | 'netBuoy' | 'beetleEgg' | 'ironBall' | 'foxStump' | 'sootTwin' | 'snowDrift' | 'krakenArm' | 'fuseSpark' | 'wheelCar' | 'strawCrow'
  | 'viceNut' | 'spiderThread' | 'webKnot' | 'hornBell' | 'crabHouse' | 'mineCage' | 'snakeBody' | 'snakeLamp' | 'seedling' | 'thistle';
/** Hard-only enemies (plan 15): two per campaign on "Schwer" and in the world tour's later laps; `rocket` is what the fireworks battery fires. */
export type HardFoeKind = 'smogAmpel' | 'leafBlower' | 'bramble' | 'tinder' | 'iceMirror' | 'rime' | 'sponge' | 'seaMine' | 'thumper' | 'minecart' | 'fireworks' | 'motionLamp' | 'locusts' | 'dustDevil' | 'rocket';
export type EnemyKind = CityEnemyKind | FlowerKind | ForestEnemyKind | MountainEnemyKind | AnimalKind | OceanEnemyKind | MineEnemyKind | NightEnemyKind | PrairieEnemyKind | MidBossKind | MidPartKind | HardFoeKind;

/** How an enemy shoots: `count` shots over an `arc` (radians), aimed at the cloud or in a rotating ring. */
export interface ShotPattern {
  count: number;
  arc: number;
  aimed: boolean;
  speed: number;
  /** Seconds between the shots of a burst: they all fly the same way, one after another, instead of fanning out. */
  burst?: number;
  /** Each shot of the burst turns by this much (radians): the snow cannon's sweeping arc. */
  sweep?: number;
  /** One shot of a ring flies straight at the cloud (the ring turns with it) instead of the ring pointing anywhere. */
  ringAim?: boolean;
  /** What "Schwer" changes about the volley. */
  hard?: { count?: number; ringAim?: boolean };
}

export interface EnemyDef {
  hp: number;
  /** Collision radius in field units. */
  r: number;
  /** Upward speed in field units per second (enemies enter from below). */
  speed: number;
  /** Horizontal sine sway: amplitude in units and angular speed. */
  swayAmp: number;
  swaySpeed: number;
  /** Seconds between volleys; 0 = never shoots. */
  fireInterval: number;
  pattern?: ShotPattern;
  /** Ground object: stands on the city's ground line instead of rising. */
  ground?: boolean;
  /** Seconds until it leaves on its own (0 = never). */
  lifetime?: number;
  /** Spits a `spawns` enemy every this many seconds (smokestack: smog puff, disposable grill: ember sprite). */
  spawnInterval?: number;
  spawns?: EnemyKind;
  /** Elite: defeating it offers a card pick in the middle of the section. */
  elite?: boolean;
  /** Rises to this height, then hovers there for `time` seconds once (exhaust drone, plan 03 §3). */
  hover?: { y: number; time: number };
  /** Fires by turns with the others of its kind: after one fires, the others wait at least half its interval (the Factory Stack's pipe drones, 2026-12-14). */
  alternate?: boolean;
  /** Points for the score; defaults to the hit points (the ×10 scale makes a 2-hit enemy worth 20). */
  points?: number;
  /** Harmless flower (plan 04 §3): no contact damage, soaks up drops, and when its hit points are gone it blooms instead of bursting. */
  flower?: { points: number; charge: number };
  /** Thirsty buds that sprout where it is put out. */
  sprouts?: number;
  /** What sprouts instead of a bud (the plastic islet releases fish). */
  sproutKind?: EnemyKind;
  /** Seconds a volley is announced before it flies (the toxic drum's lid pops). */
  telegraph?: number;
  /** Ballistic flight (coal lumps): flung up with speed `v`, pulled back by `g`; it leaves once it fell back below the field. */
  ballistic?: { v: number; g: number };
  /** Light enemies drift with the pit's gusts; heavy ones (machines) do not (plan 07 §3). */
  light?: boolean;
  /** Ground object that drives left and right at this speed (dump truck). */
  drive?: number;
  /** Tips a volley of `n` lumps of `kind` every `fireInterval` seconds. */
  lobs?: { kind: EnemyKind; n: number };
  /** Burst charge: seconds until it bursts (ring of `pattern` plus 4 coal lumps); shooting it first defuses it. */
  fuse?: number;
  /** Carries a light: when it goes out, a marked one lights a star (plan 08 §3). */
  lamp?: boolean;
  /** Stars it lights at once when it goes out (the mirror ball). */
  stars?: number;
  /** Searchlight: its beam sweeps `sweep` rad/s (amplitude 0.9 rad), is `half` wide (radians) and fires 3 embers along itself every `every` s. */
  beam?: { every: number; half: number; sweep: number };
  /** Moth: circles a lamp, harmless, shots pass through; when the lamp goes out it flies off free. */
  moth?: boolean;
  /** Conveyor belt: a lane that carries `beltLump`s from one terrace to the other for `time` seconds, one every `every`. */
  belt?: { time: number; every: number; speed: number; drop: number };
  /** Seconds between the shots of a burst per look, for enemies that come in several looks (bottle, matchstick). */
  lookGaps?: number[];
  /**
   * Glass shard, a magnifying glass (plan 04): a faint cone of sunlight gathers for `telegraph` s towards a focus where the
   * cloud was (at most `range` px away), then the focus burns for `burn` s with radius `focusR`. `fireInterval` is the time between cones.
   */
  glint?: { telegraph: number; burn: number; focusR: number; range: number };
  /** Gondola: runs sideways along a cable at this speed instead of rising (plan 05 §5). */
  cable?: { speed: number };
  /** Splits into `n` of `kind` when defeated (big soot snowball). */
  splits?: { kind: EnemyKind; n: number };
  /** Every `every`th volley is a thrown `kind` instead of nothing extra (soot yeti throws a snowball upward). */
  throws?: { kind: EnemyKind; every: number };
  /** Coal lumps a blast charge scatters when it bursts. */
  fuseLumps?: number;
  /** Tongues of flame a stubble fire sends straight up when it flares (fast shots, a little apart). */
  tongues?: number;
  /** Every `every`th volley is followed by a ring of `count` shots (the pivot arm, plan 11 §5). */
  ring?: { every: number; count: number; speed: number };
  /** Crop duster: leaves a drop of poison mist every `every` s that rises slowly at `speed` and fades after `life` s. */
  mist?: { every: number; speed: number; life: number };
  /** Hard-only enemy (plan 15, hardfoes.ts): moved and run by `stepFoe`, drops no coins, never pushed by the cloud's weapons. */
  hard?: boolean;
  /** Rises from the bottom edge to the height its spawn gives (`y`) and stays there (the sea mine, the minecart's switch box). */
  anchor?: boolean;
}

/** The two hard-only enemies of each campaign (plan 15): A from wave 2 on, B from wave 4 on; on "Extrem" both from wave 1 on. */
export const HARD_FOES: Record<CampaignId, [EnemyKind, EnemyKind]> = {
  city: ['smogAmpel', 'leafBlower'],
  forest: ['bramble', 'tinder'],
  mountains: ['iceMirror', 'rime'],
  ocean: ['sponge', 'seaMine'],
  mine: ['thumper', 'minecart'],
  night: ['fireworks', 'motionLamp'],
  prairie: ['locusts', 'dustDevil'],
};

/** Plastic bags and bottles come in three looks, picked from the spawn position. */
export const lookOf = (e: { baseX: number; look?: number }) => e.look ?? Math.floor(Math.abs(e.baseX)) % 3;
/** The animals of the ocean campaign (plan 06 §3). */
export const ANIMALS: EnemyKind[] = ['fish', 'gull', 'turtle', 'dolphin', 'moth'];
/** Kinds that come in three looks: bags and bottles in the City, buds (pink / violet / white) and matchsticks (single / pair / burnt) in the forest. */
export const THREE_LOOKS: EnemyKind[] = ['plasticBag', 'plasticBottle', 'bud', 'matchstick'];
/** Seconds between the caps of a bottle's burst for the three looks (water bottle, soda bottle, jug), plan 03 §3. */
export const BOTTLE_GAPS = [0.26, 0.34, 0.44];
/** Seconds between the sparks of a matchstick's salvo for the three looks (single, crossed pair, burnt). */
export const MATCH_GAPS = [0.3, 0.22, 0.4];

/** Matches the drawn ember diamond (the glow around it is harmless). */
export const ENEMY_SHOT_RADIUS = 6;
/** The forest's sparks are a bit smaller than the City's ember shots (plan 04 §2). */
export const SPARK_RADIUS = 5;
/** Enemy shots (bosses included) are drawn and hit at 70 % of their former size (owner, 2026-12-06). */
export const ENEMY_SHOT_SCALE = 0.7;
/** Collision radius of an enemy shot in a campaign. */
export const shotRadius = (campaign: CampaignId) => (campaign === 'forest' || campaign === 'ocean' ? SPARK_RADIUS : ENEMY_SHOT_RADIUS) * ENEMY_SHOT_SCALE;
/** Ordinary enemies fire less often than their `fireInterval` says (difficulty.ts); bosses keep their rhythm. */
export const ENEMY_FIRE_SLOW = DIFFICULTY.fire;
/** Seconds between two volleys (or lobs, or glints) of an enemy; `scale` is the section's fire knob (difficulty.ts). */
export const fireGap = (def: EnemyDef, scale = ENEMY_FIRE_SLOW) => def.fireInterval * scale;

/** Ice shell (plan 05 §3): hit points on the ×10 scale, the share of damage that gets through from non-piercing shots, the radius growth, and the seconds of Unterkühlt after it breaks. */
export const ICE_HP = 40;
export const ICE_HALF = 0.5;
export const ICE_GROW = 1.4;
export const ICE_CHILL = 2;

/** Hit points are on the ×10 scale (a plain drop does BASE_DAMAGE = 10). Collision radii follow the drawn shapes (playtest 6). Starting values from plan 03 §3, raised after playtest 2 (sections 1 and 2 were far too easy). */
export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  smogPuff: { hp: 20, r: 21, speed: 48, swayAmp: 12, swaySpeed: 1.0, fireInterval: 0 },
  sootFlake: { hp: 10, r: 9, speed: 125, swayAmp: 20, swaySpeed: 2.4, fireInterval: 0 },
  exhaustDrone: { hp: 20, r: 13, speed: 42, swayAmp: 10, swaySpeed: 0.8, fireInterval: 2.1, pattern: { count: 3, arc: 0.45, aimed: true, speed: 105 }, hover: { y: 400, time: 1.2 } },
  plasticBag: { hp: 30, r: 14, speed: 55, swayAmp: 46, swaySpeed: 1.7, fireInterval: 0 },
  plasticBottle: { hp: 50, r: 13, speed: 48, swayAmp: 6, swaySpeed: 0.7, fireInterval: 2.4, pattern: { count: 3, arc: 0, aimed: true, speed: 80, burst: 0.3 }, lookGaps: BOTTLE_GAPS },
  smokestack: { hp: 120, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, spawnInterval: 4, spawns: 'smogPuff' },
  // the boss's side pipes after they broke off (phase 2); spawned by the boss only, which sets their hit
  // points (half of phase 2's share of the stack's health each); they hover and sway for good
  pipeDrone: { hp: 2000, r: 16, speed: 50, swayAmp: 34, swaySpeed: 0.9, fireInterval: 2.4, pattern: { count: 3, arc: 0.4, aimed: true, speed: 95 }, hover: { y: 380, time: Infinity }, alternate: true },
  oilDrop: { hp: 300, r: 22, speed: 30, swayAmp: 18, swaySpeed: 0.9, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true },
  // ---- Forest (plan 04 §3, §4). Flower hit points are in hits of the base drop, ×10
  // (lowered by the owner's wish on 2026-12-26: bud 20, bell 30, sunflower 80 before).
  bud: { hp: 10, r: 12, speed: 38, swayAmp: 8, swaySpeed: 0.9, fireInterval: 0, flower: { points: 50, charge: 0.04 } },
  // one bell of a bellflower vine: the waves send three side by side, a horizontal fence of three targets
  bellflower: { hp: 20, r: 11, speed: 42, swayAmp: 6, swaySpeed: 0.8, fireInterval: 0, flower: { points: 40, charge: 0.03 } },
  dandelion: { hp: 10, r: 10, speed: 58, swayAmp: 46, swaySpeed: 1.5, fireInterval: 0, flower: { points: 30, charge: 0.02 } },
  sunflower: { hp: 50, r: 26, speed: 20, swayAmp: 0, swaySpeed: 0, fireInterval: 0, flower: { points: 300, charge: 0.1 } },
  barkBeetle: { hp: 10, r: 9, speed: 135, swayAmp: 22, swaySpeed: 2.6, fireInterval: 0 },
  emberSprite: { hp: 20, r: 13, speed: 44, swayAmp: 10, swaySpeed: 0.8, fireInterval: 1.6, pattern: { count: 3, arc: 0.45, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 } },
  matchstick: { hp: 30, r: 9, speed: 50, swayAmp: 12, swaySpeed: 1.0, fireInterval: 2.4, pattern: { count: 3, arc: 0, aimed: true, speed: 95, burst: 0.3 }, lookGaps: MATCH_GAPS },
  grill: { hp: 120, r: 22, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, spawnInterval: 4, spawns: 'emberSprite', sprouts: 2 },
  glassShard: { hp: 40, r: 11, speed: 40, swayAmp: 8, swaySpeed: 0.7, fireInterval: 3, glint: { telegraph: 0.9, burn: 0.45, focusR: 12, range: 300 } },
  // ---- Mountains (plan 05 §5)
  blackSnow: { hp: 10, r: 9, speed: 130, swayAmp: 24, swaySpeed: 2.2, fireInterval: 0 },
  snowball: { hp: 30, r: 15, speed: 45, swayAmp: 8, swaySpeed: 0.8, fireInterval: 0 },
  snowballBig: { hp: 60, r: 22, speed: 38, swayAmp: 8, swaySpeed: 0.7, fireInterval: 0, splits: { kind: 'snowball', n: 2 } },
  cup: { hp: 20, r: 13, speed: 42, swayAmp: 10, swaySpeed: 0.8, fireInterval: 1.6, pattern: { count: 3, arc: 0.45, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 } },
  // gondolas run along a cable at a fixed height; the chair lift is fast, the closed cabin slow and tough
  gondola: { hp: 60, r: 15, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 1.2, pattern: { count: 1, arc: 0, aimed: true, speed: 110 }, cable: { speed: 105 } },
  cabin: { hp: 90, r: 18, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 1.2, pattern: { count: 1, arc: 0, aimed: true, speed: 110 }, cable: { speed: 60 } },
  // a slow sweeping arc of 6 embers, one after another
  cannon: { hp: 120, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 3.5, pattern: { count: 6, arc: 0, aimed: true, speed: 62, burst: 0.2, sweep: 0.2 }, ground: true, lifetime: 16 },
  yeti: { hp: 300, r: 26, speed: 28, swayAmp: 22, swaySpeed: 0.8, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true, throws: { kind: 'snowball', every: 2 } },
  // ---- Ocean (plan 06 §3, §4). The animals' hit points are those of the plastic that holds them.
  fish: { hp: 20, r: 12, speed: 40, swayAmp: 22, swaySpeed: 1.1, fireInterval: 0, flower: { points: 50, charge: 0.04 } },
  gull: { hp: 10, r: 13, speed: 62, swayAmp: 48, swaySpeed: 1.8, fireInterval: 0, flower: { points: 40, charge: 0.04 } },
  turtle: { hp: 50, r: 22, speed: 20, swayAmp: 6, swaySpeed: 0.6, fireInterval: 0, flower: { points: 150, charge: 0.04 } },
  dolphin: { hp: 80, r: 30, speed: 24, swayAmp: 0, swaySpeed: 0, fireInterval: 0, flower: { points: 300, charge: 0.1 } },
  microplastic: { hp: 10, r: 9, speed: 130, swayAmp: 24, swaySpeed: 2.4, fireInterval: 0 },
  oilSlick: { hp: 30, r: 20, speed: 40, swayAmp: 12, swaySpeed: 0.9, fireInterval: 0 },
  jellyBag: { hp: 20, r: 15, speed: 46, swayAmp: 14, swaySpeed: 1.2, fireInterval: 1.6, pattern: { count: 3, arc: 0.45, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 } },
  // the lid pops (0.8 s), then a ring of 6 embers
  toxicDrum: { hp: 60, r: 15, speed: 42, swayAmp: 8, swaySpeed: 0.8, fireInterval: 3, telegraph: 0.8, pattern: { count: 6, arc: Math.PI * 2, aimed: false, speed: 70, hard: { count: 8, ringAim: true } } },
  oilRig: { hp: 120, r: 22, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 3, pattern: { count: 3, arc: 0.5, aimed: true, speed: 90 }, ground: true, lifetime: 16, spawnInterval: 4, spawns: 'oilSlick' },
  plasticIslet: { hp: 300, r: 26, speed: 28, swayAmp: 16, swaySpeed: 0.7, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 50 }, elite: true, sprouts: 3, sproutKind: 'fish' },
  // ---- Open-pit mine (plan 07 §5)
  coalLump: { hp: 10, r: 10, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ballistic: { v: 330, g: 150 }, light: true },
  beltLump: { hp: 10, r: 9, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ballistic: { v: 0, g: 150 }, light: true },
  dustPlume: { hp: 20, r: 18, speed: 40, swayAmp: 12, swaySpeed: 0.9, fireInterval: 0, light: true },
  briquette: { hp: 20, r: 13, speed: 44, swayAmp: 10, swaySpeed: 0.8, fireInterval: 1.6, pattern: { count: 3, arc: 0.45, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 } },
  dumpTruck: { hp: 100, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 4, ground: true, lifetime: 18, drive: 40, lobs: { kind: 'coalLump', n: 3 } },
  blastCharge: { hp: 30, r: 12, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, fuse: 2, fuseLumps: 4, pattern: { count: 6, arc: Math.PI * 2, aimed: false, speed: 70 } },
  conveyor: { hp: 0, r: 0, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, belt: { time: 8, every: 0.9, speed: 90, drop: 110 } },
  // a burning block of coal seam: ring of 8 slow embers every 3 s, every second time a volley of lumps
  smoulderingSeam: { hp: 300, r: 24, speed: 28, swayAmp: 16, swaySpeed: 0.7, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 50 }, elite: true, throws: { kind: 'coalLump', every: 2 } },
  // ---- Starry night (plan 08 §5)
  showDrone: { hp: 10, r: 9, speed: 130, swayAmp: 22, swaySpeed: 2.4, fireInterval: 0, lamp: true },
  skyLantern: { hp: 20, r: 16, speed: 40, swayAmp: 14, swaySpeed: 0.9, fireInterval: 0, lamp: true },
  adDrone: { hp: 20, r: 13, speed: 44, swayAmp: 10, swaySpeed: 0.8, fireInterval: 1.6, pattern: { count: 3, arc: 0.45, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 }, lamp: true },
  // charges for 0.8 s (a growing white glow), then a fast line of 5 embers
  flashCamera: { hp: 40, r: 13, speed: 44, swayAmp: 8, swaySpeed: 0.7, fireInterval: 3.2, telegraph: 0.8, pattern: { count: 5, arc: 0, aimed: true, speed: 190, burst: 0.07 }, lamp: true },
  skyBeamer: { hp: 120, r: 22, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 18, lamp: true, beam: { every: 4, half: 0.12, sweep: 0.9 } },
  mirrorBall: { hp: 300, r: 22, speed: 30, swayAmp: 16, swaySpeed: 0.7, fireInterval: 2.5, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true, lamp: true, stars: 3 },
  moth: { hp: 10, r: 10, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, flower: { points: 30, charge: 0.03 }, moth: true },
  // ---- Prairie (plan 11 §5). Plan hit points ×10.
  chaffSwirl: { hp: 10, r: 9, speed: 125, swayAmp: 24, swaySpeed: 2.2, fireInterval: 0 },
  fertiliserSack: { hp: 30, r: 17, speed: 40, swayAmp: 10, swaySpeed: 0.8, fireInterval: 0, splits: { kind: 'pellet', n: 3 } },
  pellet: { hp: 10, r: 7, speed: 150, swayAmp: 10, swaySpeed: 2, fireInterval: 0 },
  sprayCan: { hp: 20, r: 13, speed: 44, swayAmp: 10, swaySpeed: 0.8, fireInterval: 1.8, pattern: { count: 2, arc: 0.3, aimed: true, speed: 100 }, hover: { y: 400, time: 1.2 } },
  // a tractor with a long spray boom: drives along the field, a fan of 7 slow poison drops every 4 s
  fieldSprayer: { hp: 100, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 4, pattern: { count: 7, arc: 1.5, aimed: true, speed: 60 }, ground: true, lifetime: 18, drive: 36 },
  // crosses the field once at a fixed height (its flight line is announced like a cable) and leaves a trail of poison mist
  cropDuster: { hp: 60, r: 16, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, cable: { speed: 80 }, mist: { every: 0.32, speed: 24, life: 3 } },
  // glows for 1.2 s, then flares: a ring of 6 embers and two tongues of flame; put out before that, it is gone
  stubbleFire: { hp: 30, r: 13, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, fuse: 1.2, tongues: 2, pattern: { count: 6, arc: Math.PI * 2, aimed: false, speed: 70 } },
  // the irrigation arm turns: a spiral of 10 slow drops every 3 s, every third time a ring of 8 after it
  pivotArm: { hp: 300, r: 24, speed: 28, swayAmp: 14, swaySpeed: 0.6, fireInterval: 3, pattern: { count: 10, arc: 0, aimed: false, speed: 55, burst: 0.12, sweep: 0.62 }, elite: true, ring: { every: 3, count: 8, speed: 50 } },
  // the combine's straw bales (plan 11 §7): a row rises as a wall; the boss sets their hit points
  bale: { hp: 40, r: 14, speed: 60, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  // ---- Mid-bosses (plan 12): moved by midboss.ts; hit points ×10 (×HARD.bossHp on "Schwer", not scaled by the section),
  // set so an aiming rain cloud with two cards needs about 40–50 s (owner's 2026-12-19 calibration)
  jamBus: { hp: 2800, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  jamCar: { hp: 200, r: 17, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 50 },
  beetleQueen: { hp: 4000, r: 28, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  beetleEgg: { hp: 40, r: 12, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 20 },
  groomer: { hp: 2700, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  ghostNet: { hp: 2200, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  netBuoy: { hp: 300, r: 13, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 100 },
  megaDrill: { hp: 3600, r: 28, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  laserRig: { hp: 4800, r: 26, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  balePress: { hp: 2200, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  // the second ones (0.13.0, midbosses2.ts); parts with 9999 take no damage of their own: they count hits or pass it on
  wreckingBall: { hp: 3800, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  ironBall: { hp: 9999, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  emberFox: { hp: 3600, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  foxStump: { hp: 9999, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  sootBall: { hp: 2100, r: 56, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  sootTwin: { hp: 9999, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  snowDrift: { hp: 50, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 20 },
  trashKraken: { hp: 5600, r: 46, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  krakenArm: { hp: 9999, r: 14, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  blastMaster: { hp: 5000, r: 34, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  fuseSpark: { hp: 9999, r: 13, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  ferrisWheel: { hp: 3800, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  wheelCar: { hp: 9999, r: 16, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  scarecrow: { hp: 2600, r: 34, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  strawCrow: { hp: 80, r: 14, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 50 },
  // the third mid-bosses (midbosses3.ts)
  vice: { hp: 3800, r: 34, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  viceNut: { hp: 9999, r: 17, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  pitchSpider: { hp: 4600, r: 26, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  spiderThread: { hp: 9999, r: 9, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  webKnot: { hp: 9999, r: 8, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  grumbleHorn: { hp: 4300, r: 34, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  hornBell: { hp: 9999, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  canCrab: { hp: 3200, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  crabHouse: { hp: 160, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 20 },
  windingTower: { hp: 4600, r: 30, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  mineCage: { hp: 9999, r: 27, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  neonSnake: { hp: 4800, r: 16, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  snakeBody: { hp: 9999, r: 12, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  snakeLamp: { hp: 9999, r: 11, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  seedDrill: { hp: 2600, r: 34, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 1500 },
  seedling: { hp: 9999, r: 13, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 0 },
  thistle: { hp: 60, r: 14, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 20 },
  // ---- Hard-only enemies (plan 15): moved by hardfoes.ts, hit points ×10 like the rest
  smogAmpel: { hp: 140, r: 18, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, points: 200, hard: true },
  leafBlower: { hp: 60, r: 16, speed: 45, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 180, hard: true },
  bramble: { hp: 120, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, points: 200, hard: true },
  tinder: { hp: 70, r: 17, speed: 30, swayAmp: 10, swaySpeed: 0.7, fireInterval: 0, points: 220, hard: true },
  iceMirror: { hp: 90, r: 19, speed: 35, swayAmp: 8, swaySpeed: 0.6, fireInterval: 0, points: 220, hard: true },
  rime: { hp: 80, r: 16, speed: 70, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 200, hard: true },
  sponge: { hp: 100, r: 18, speed: 40, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 200, hard: true },
  seaMine: { hp: 50, r: 15, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 180, hard: true, anchor: true },
  thumper: { hp: 150, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, points: 200, hard: true },
  minecart: { hp: 120, r: 16, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 220, hard: true, anchor: true },
  fireworks: { hp: 120, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, points: 200, hard: true },
  rocket: { hp: 10, r: 7, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 20, hard: true, lamp: true, stars: 1 },
  motionLamp: { hp: 100, r: 18, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 18, points: 220, hard: true, lamp: true, stars: 1 },
  locusts: { hp: 120, r: 24, speed: 70, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 220, hard: true },
  dustDevil: { hp: 90, r: 16, speed: 50, swayAmp: 0, swaySpeed: 0, fireInterval: 0, points: 200, hard: true },
  emberCone: { hp: 300, r: 22, speed: 30, swayAmp: 18, swaySpeed: 0.9, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true, sprouts: 3 },
};
