import type { AvatarId } from '../game/save';

/**
 * The attack each cloud shows on the loading screen (owner, 2026-12-24; before, every cloud rained): the play field's own
 * shots and rhythm in small. Falling shots come in volleys (`shots`); what is no falling shot is drawn (`fx`).
 */
export interface Lane {
  /** Start beside the cloud's middle and drift on the way down, in px. */
  x: number;
  dx?: number;
  /** Start later than the volley, as a share of the way. */
  lag?: number;
}
export interface FallingAttack {
  kind: 'shots';
  /** The sprite on dark and on light paper, its size against the drawn one. */
  sprite: string;
  light?: string;
  scale: number;
  /** Colour laid over the sprite, on dark and on light paper. */
  tint?: { dark?: number; light?: number };
  lanes: Lane[];
  /** Volleys on their way at once, and the seconds a shot takes to fall. */
  volleys: number;
  time: number;
  /** Turns while it falls; points along its way; shrinks and ends in cold air at this share of the way; pulls a thread. */
  spin?: boolean;
  aim?: boolean;
  reach?: number;
  thread?: boolean;
}
export type Attack = FallingAttack | { kind: 'bolt' | 'beam' | 'rings' | 'curtain' | 'funnel' | 'pour' | 'herd' };

export const ATTACKS: Record<AvatarId, Attack> = {
  rainCloud: { kind: 'shots', sprite: 'drop', light: 'dropF', scale: 1.5, lanes: [{ x: -13 }, { x: 13, lag: 0.04 }], volleys: 3, time: 1.1 },
  thundercell: { kind: 'bolt' },
  rainbowCloud: { kind: 'beam' },
  hailCloud: { kind: 'shots', sprite: 'hail', light: 'hailI', scale: 1.7, lanes: [{ x: -17 }, { x: 17 }], volleys: 2, time: 1.2 },
  swirlCloud: { kind: 'rings' },
  gustCloud: { kind: 'shots', sprite: 'gustFan', scale: 1.5, lanes: [{ x: -14, dx: -46 }, { x: 0 }, { x: 14, dx: 46 }], volleys: 2, time: 1, aim: true },
  auroraCloud: { kind: 'curtain' },
  tornadoCloud: { kind: 'funnel' },
  bloodSnowCloud: { kind: 'shots', sprite: 'bloodFlake', scale: 1.4, lanes: [{ x: -12, dx: -22 }, { x: 0, lag: 0.03 }, { x: 12, dx: 22 }], volleys: 3, time: 1, spin: true },
  virgaCloud: { kind: 'shots', sprite: 'drop', light: 'dropF', scale: 1.7, lanes: [{ x: 0 }], volleys: 3, time: 1.1, reach: 0.62 },
  acidCloud: { kind: 'shots', sprite: 'acidBead', scale: 1.5, tint: { light: 0x8ea468 }, lanes: [{ x: 0 }], volleys: 4, time: 0.9, thread: true },
  rustCloud: { kind: 'shots', sprite: 'rustDrop', scale: 1.8, tint: { dark: 0xf0a468, light: 0xa85a28 }, lanes: [{ x: 0 }], volleys: 2, time: 1.1 },
  mammatusCloud: { kind: 'pour' },
  flockCloud: { kind: 'herd' },
};

/** Schäfchenwolke: where its small clouds fly beside the big one, and the extra each lets fall. */
export const HERD: { x: number; y: number; sprite: string; light?: string; scale: number; time: number; spin?: boolean }[] = [
  { x: -80, y: 40, sprite: 'rustDrop', scale: 0.8, time: 1.5 },
  { x: -46, y: 62, sprite: 'hail', light: 'hailI', scale: 1.3, time: 1.1 },
  { x: 46, y: 62, sprite: 'drop', light: 'dropF', scale: 1.1, time: 0.9 },
  { x: 80, y: 40, sprite: 'bloodFlake', scale: 1.1, time: 1.3, spin: true },
];

/** The colour of Virga's cold air on dark and on light paper. */
export const MIST = { dark: 0xb4d4ee, light: 0x86a9c8 };

/** Where every shot of a falling attack is on its way (0 to 1) at the start, spread evenly so no gap opens. */
export const shotsOf = (a: FallingAttack) =>
  Array.from({ length: a.volleys }, (_, v) => a.lanes.map((l, i) => ({ key: `${v}-${i}`, x: l.x, dx: l.dx ?? 0, at: ((v + 0.5) / a.volleys + 1 - (l.lag ?? 0)) % 1 }))).flat();

/** An SVG colour matrix that multiplies a sprite's colours by `c`, as Pixi's tint does. */
export const tintMatrix = (c: number) => {
  const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255].map((v) => (v / 255).toFixed(3));
  return `${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0`;
};
