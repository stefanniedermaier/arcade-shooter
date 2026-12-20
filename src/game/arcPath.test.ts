import { Graphics, buildLine } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import { arcPath } from './arcPath';

/** The stroke vertices Pixi builds for the first sub-path drawn into `g`. */
function strokeVerts(g: Graphics): number[] {
  g.stroke({ width: 14, color: 0 });
  const ins = g.context.instructions[0] as unknown as { data: { path: { shapePath: { shapePrimitives: { shape: { points: number[] } }[] } } } };
  const verts: number[] = [];
  buildLine(ins.data.path.shapePath.shapePrimitives[0].shape.points, { width: 14, alignment: 0.5, miterLimit: 10, join: 'miter', cap: 'butt' } as never, false, false, verts, []);
  return verts;
}

describe('arcPath (owner\'s video, 2026-12-20: streaks to the corner on a phone)', () => {
  it('moveTo plus Pixi\'s arc repeats the start point, and the stroke gets NaN vertices', () => {
    const g = new Graphics();
    const a0 = 3.4;
    g.moveTo(200 + Math.cos(a0) * 101.3, 300 + Math.sin(a0) * 101.3).arc(200, 300, 101.3, a0, a0 + 0.2);
    expect(strokeVerts(g).some((v) => !Number.isFinite(v))).toBe(true);
  });
  it('arcPath strokes without NaN, for the oil rings, the smoke veil and the sweep', () => {
    for (const [r, a0, a1] of [[101.3, 3.4, 3.6], [24, 0.3, 0.72], [90, -2.6, -2.5], [140, Math.PI - 0.04, Math.PI * 2 + 0.04]]) {
      const verts = strokeVerts(arcPath(new Graphics(), 200, 300, r, a0, a1));
      expect(verts.length).toBeGreaterThan(0);
      expect(verts.every((v) => Number.isFinite(v))).toBe(true);
    }
  });
});
