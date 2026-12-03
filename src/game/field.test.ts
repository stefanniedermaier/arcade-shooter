import { describe, expect, it } from 'vitest';
import { FIELD_H, FIELD_W, fitField } from './field';

describe('fitField', () => {
  it('fills a screen with the same aspect ratio', () => {
    expect(fitField(FIELD_W * 2, FIELD_H * 2)).toEqual({ scale: 2, x: 0, y: 0 });
  });

  it('adds side margins on a wide screen', () => {
    const fit = fitField(1280, 640);
    expect(fit.scale).toBe(1);
    expect(fit.x).toBe((1280 - FIELD_W) / 2);
    expect(fit.y).toBe(0);
  });

  it('adds top and bottom margins on a very tall screen', () => {
    const fit = fitField(360, 1000);
    expect(fit.scale).toBe(1);
    expect(fit.y).toBe((1000 - FIELD_H) / 2);
  });
});
