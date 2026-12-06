import { describe, expect, it } from 'vitest';
import { balanceIndex, cloudDps } from './balance';
import type { AvatarId } from './save';

/** Plan 02 §8: every cloud is about as strong as the rain cloud, half single target, half waves. */
describe('cloud balance', () => {
  const avatars: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];
  const rain = cloudDps('rainCloud');
  it.each(avatars)('%s stays within 8 % of the rain cloud', (a) => {
    expect(Math.abs(balanceIndex(cloudDps(a), rain) - 1)).toBeLessThan(0.08);
  });
});
