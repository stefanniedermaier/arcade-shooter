import { loadInput, saveInput, type InputMode } from './save';

/** Player settings, stored on the device only (plan 01 §8); they live in the versioned save (plan 09 §3). */
export type { InputMode };

export const loadInputMode = (): InputMode => loadInput();
export const saveInputMode = (mode: InputMode): void => saveInput(mode);

/** Joystick: finger offset (px) that counts as full deflection, and the cloud's top speed in field units per second. */
export const JOY_RADIUS = 56;
export const JOY_SPEED = 300;

/** Movement for one frame from a joystick offset in pixels; a small dead zone avoids drift. */
export function joystickMove(offX: number, offY: number, dt: number): { dx: number; dy: number } {
  const len = Math.hypot(offX, offY);
  if (len < 6) return { dx: 0, dy: 0 };
  const k = Math.min(1, len / JOY_RADIUS);
  return { dx: (offX / len) * k * JOY_SPEED * dt, dy: (offY / len) * k * JOY_SPEED * dt };
}
