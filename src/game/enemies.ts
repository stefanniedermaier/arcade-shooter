export type EnemyKind = 'smogPuff' | 'sootFlake';

export interface EnemyDef {
  hp: number;
  /** Collision radius in field units. */
  r: number;
  /** Upward speed in field units per second (enemies enter from below). */
  speed: number;
  /** Horizontal sine sway: amplitude in units and angular speed. */
  swayAmp: number;
  swaySpeed: number;
}

/** Starting values from plan 03 §3; to be tuned in playtests. */
export const ENEMY_DEFS: Record<EnemyKind, EnemyDef> = {
  smogPuff: { hp: 2, r: 17, speed: 55, swayAmp: 14, swaySpeed: 1.2 },
  sootFlake: { hp: 1, r: 9, speed: 150, swayAmp: 26, swaySpeed: 3.2 },
};
