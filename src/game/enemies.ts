export type EnemyKind = 'smogPuff' | 'sootFlake' | 'exhaustDrone' | 'plasticBag' | 'plasticBottle' | 'smokestack' | 'oilDrop' | 'pipeDrone';

/** How an enemy shoots: `count` shots over an `arc` (radians), aimed at the cloud or in a rotating ring. */
export interface ShotPattern {
  count: number;
  arc: number;
  aimed: boolean;
  speed: number;
  /** Seconds between the shots of a burst: they all fly the same way, one after another, instead of fanning out. */
  burst?: number;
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
  /** Spits a smog puff every this many seconds (smokestack). */
  spawnInterval?: number;
  /** Elite: defeating it offers a card pick in the middle of the section. */
  elite?: boolean;
  /** Rises to this height, then hovers there for `time` seconds once (exhaust drone, plan 03 §3). */
  hover?: { y: number; time: number };
}

/** Plastic bags and bottles come in three looks, picked from the spawn position. */
export const lookOf = (e: { baseX: number }) => Math.floor(Math.abs(e.baseX)) % 3;
/** Seconds between the caps of a bottle's burst for the three looks (water bottle, soda bottle, jug), plan 03 §3. */
export const BOTTLE_GAPS = [0.26, 0.34, 0.44];

/** Matches the drawn ember diamond (the glow around it is harmless). */
export const ENEMY_SHOT_RADIUS = 6;

/** Hit points are on the ×10 scale (a plain drop does BASE_DAMAGE = 10). Collision radii follow the drawn shapes (playtest 6). Starting values from plan 03 §3, raised after playtest 2 (sections 1 and 2 were far too easy). */
export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  smogPuff: { hp: 20, r: 21, speed: 48, swayAmp: 12, swaySpeed: 1.0, fireInterval: 0 },
  sootFlake: { hp: 10, r: 9, speed: 125, swayAmp: 20, swaySpeed: 2.4, fireInterval: 0 },
  exhaustDrone: { hp: 20, r: 13, speed: 42, swayAmp: 10, swaySpeed: 0.8, fireInterval: 2.1, pattern: { count: 3, arc: 0.45, aimed: true, speed: 105 }, hover: { y: 400, time: 1.2 } },
  plasticBag: { hp: 30, r: 14, speed: 55, swayAmp: 46, swaySpeed: 1.7, fireInterval: 0 },
  plasticBottle: { hp: 50, r: 13, speed: 48, swayAmp: 6, swaySpeed: 0.7, fireInterval: 2.4, pattern: { count: 3, arc: 0, aimed: true, speed: 80, burst: 0.3 } },
  smokestack: { hp: 120, r: 24, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, spawnInterval: 4 },
  // the boss's side pipes after they broke off (phase 2); spawned by the boss only, which sets their hit
  // points (half of phase 2's share of the stack's health each); they hover and sway for good
  pipeDrone: { hp: 2000, r: 16, speed: 50, swayAmp: 34, swaySpeed: 0.9, fireInterval: 2.4, pattern: { count: 3, arc: 0.4, aimed: true, speed: 95 }, hover: { y: 380, time: Infinity } },
  oilDrop: { hp: 300, r: 22, speed: 30, swayAmp: 18, swaySpeed: 0.9, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true },
};
