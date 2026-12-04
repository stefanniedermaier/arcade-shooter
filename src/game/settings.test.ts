import { describe, expect, it } from 'vitest';
import { JOY_SPEED, joystickMove } from './settings';

describe('joystickMove', () => {
  it('ignores tiny offsets', () => {
    expect(joystickMove(3, 2, 0.1)).toEqual({ dx: 0, dy: 0 });
  });
  it('is proportional up to full deflection, then capped', () => {
    expect(joystickMove(28, 0, 1).dx).toBeCloseTo(JOY_SPEED / 2);
    expect(joystickMove(500, 0, 1).dx).toBeCloseTo(JOY_SPEED);
    expect(joystickMove(0, -500, 1).dy).toBeCloseTo(-JOY_SPEED);
  });
});
