import type { Graphics } from 'pixi.js';

/**
 * An arc as a sub-path of its own, as short straight pieces. Not `moveTo(start).arc(…)`: Pixi's arc adds its start point
 * once more, and a stroke over two equal points has a first piece of length 0 whose normal is 0/0. Those NaN vertices
 * are dropped by most GPUs but drawn by some phones as long streaks to the field's top-left corner (owner's video,
 * 2026-12-20: the oil rings of the maelstrom, the smoke veil of the dragon). lineTo skips a repeated point.
 */
export function arcPath(g: Graphics, x: number, y: number, r: number, a0: number, a1: number): Graphics {
  const steps = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / 6));
  g.moveTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r);
  for (let i = 1; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  return g;
}
