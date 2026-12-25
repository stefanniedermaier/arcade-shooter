import { describe, expect, it } from 'vitest';
import { ALL_AVATARS } from '../game/save';
import { spriteUrl } from '../game/spriteUrls';
import { ATTACKS, shotsOf, tintMatrix } from './cloudAttacks';

describe('the attack on the loading screen', () => {
  it('has one for every cloud, no two alike, with sprites that exist', () => {
    expect(Object.keys(ATTACKS).sort()).toEqual([...ALL_AVATARS].sort());
    expect(new Set(Object.values(ATTACKS).map((a) => JSON.stringify(a))).size).toBe(ALL_AVATARS.length);
    for (const a of Object.values(ATTACKS)) {
      if (a.kind !== 'shots') continue;
      expect(spriteUrl(a.sprite), a.sprite).toBeTruthy();
      if (a.light) expect(spriteUrl(a.light), a.light).toBeTruthy();
    }
  });
  it('spreads the volleys over the whole way, so the first look already shows them', () => {
    const rain = ATTACKS.rainCloud;
    if (rain.kind !== 'shots') throw new Error('rain falls');
    const at = shotsOf(rain).map((s) => s.at);
    expect(at).toHaveLength(6);
    expect(Math.min(...at)).toBeLessThan(0.34);
    expect(Math.max(...at)).toBeGreaterThan(0.66);
    expect(at.every((v) => v >= 0 && v < 1)).toBe(true);
  });
  it('multiplies the sprite by the tint', () => {
    expect(tintMatrix(0xff8000)).toBe('1.000 0 0 0 0 0 0.502 0 0 0 0 0 0.000 0 0 0 0 0 1 0');
  });
});
