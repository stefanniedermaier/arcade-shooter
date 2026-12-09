import { describe, expect, it } from 'vitest';
import { balanceIndex, cloudDps } from './balance';
import type { AvatarId } from './save';

/** Plan 02 §8: every cloud is about as strong as the rain cloud, half single target, half waves. */
describe('cloud balance', () => {
  const avatars: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];
  const rain = cloudDps('rainCloud');
  // each case plays a cloud through two campaigns: slower on a shared CI runner than the default 5 s allow
  // the thundercell's bolts never miss: for players it was far stronger than the bots measure, so it fires 10 % slower
  // (2026-12-09) and sits about 10 % below the bots' reference; the swirl cloud lets fast soot flakes slip between its
  // rings in play (the bots stay right above them), so its rings came closer and reach further (2026-12-09): about 10 % above
  const target = (a: AvatarId) => (a === 'thundercell' ? 1 / 1.1 : a === 'swirlCloud' ? 1.1 : 1);
  it.each(avatars)('%s stays within 8 % of the rain cloud', (a) => {
    expect(Math.abs(balanceIndex(cloudDps(a), rain) / target(a) - 1)).toBeLessThan(0.08);
  }, 30000);
});
