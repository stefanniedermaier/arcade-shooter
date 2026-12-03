export type EnemyKind = 'smogPuff' | 'sootFlake' | 'exhaustDrone' | 'plasticBag' | 'plasticBottle' | 'smokestack' | 'oilDrop';

/** How an enemy shoots: `count` shots over an `arc` (radians), aimed at the cloud or in a rotating ring. */
export interface ShotPattern {
  count: number;
  arc: number;
  aimed: boolean;
  speed: number;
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
  /** Ground object: stands at the bottom of the field instead of rising. */
  ground?: boolean;
  /** Seconds until it leaves on its own (0 = never). */
  lifetime?: number;
  /** Spits a smog puff every this many seconds (smokestack). */
  spawnInterval?: number;
  /** Elite: defeating it offers a card pick in the middle of the section. */
  elite?: boolean;
}

export const ENEMY_SHOT_RADIUS = 5;

/** Starting values from plan 03 §3, kept on the easy side after the first playtest. */
export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  smogPuff: { hp: 2, r: 17, speed: 30, swayAmp: 12, swaySpeed: 1.0, fireInterval: 0 },
  sootFlake: { hp: 1, r: 9, speed: 85, swayAmp: 20, swaySpeed: 2.4, fireInterval: 0 },
  exhaustDrone: { hp: 2, r: 12, speed: 28, swayAmp: 8, swaySpeed: 0.8, fireInterval: 2.2, pattern: { count: 1, arc: 0, aimed: true, speed: 85 } },
  plasticBag: { hp: 3, r: 14, speed: 40, swayAmp: 46, swaySpeed: 1.7, fireInterval: 0 },
  plasticBottle: { hp: 5, r: 11, speed: 36, swayAmp: 6, swaySpeed: 0.7, fireInterval: 3, pattern: { count: 3, arc: 0.7, aimed: true, speed: 70 } },
  smokestack: { hp: 12, r: 20, speed: 0, swayAmp: 0, swaySpeed: 0, fireInterval: 0, ground: true, lifetime: 16, spawnInterval: 4 },
  oilDrop: { hp: 30, r: 20, speed: 22, swayAmp: 18, swaySpeed: 0.9, fireInterval: 3, pattern: { count: 8, arc: Math.PI * 2, aimed: false, speed: 55 }, elite: true },
};
