export type EnemyKind = 'smogPuff' | 'sootFlake' | 'exhaustDrone';

export interface EnemyDef {
  hp: number;
  /** Collision radius in field units. */
  r: number;
  /** Upward speed in field units per second (enemies enter from below). */
  speed: number;
  /** Horizontal sine sway: amplitude in units and angular speed. */
  swayAmp: number;
  swaySpeed: number;
  /** Seconds between aimed shots; 0 = never shoots. */
  fireInterval: number;
}

/** Speed of the aimed ember shots (field units per second) and their radius. */
export const ENEMY_SHOT_SPEED = 85;
export const ENEMY_SHOT_RADIUS = 5;

/** Starting values; deliberately very easy after the first playtest (2026-12-03). */
export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  smogPuff: { hp: 2, r: 17, speed: 30, swayAmp: 12, swaySpeed: 1.0, fireInterval: 0 },
  sootFlake: { hp: 1, r: 9, speed: 85, swayAmp: 20, swaySpeed: 2.4, fireInterval: 0 },
  exhaustDrone: { hp: 2, r: 12, speed: 28, swayAmp: 8, swaySpeed: 0.8, fireInterval: 2.2 },
};
