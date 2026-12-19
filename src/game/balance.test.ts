import { describe, expect, it } from 'vitest';
import { balanceIndex, cloudDps } from './balance';
import type { AvatarId } from './save';

/** Plan 02 §8: every cloud is about as strong as the rain cloud, half single target, half waves. */
describe('cloud balance', () => {
  const avatars: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud'];
  const rain = cloudDps('rainCloud');
  // each case plays a cloud through two campaigns: slower on a shared CI runner than the default 5 s allow
  // the thundercell's bolts never miss: for players it was far stronger than the bots measure, so it fires 10 % slower
  // (2026-12-09) and jumps once less (2026-12-11): about a quarter below the bots' reference. The swirl cloud lets fast
  // soot flakes slip between its rings in play (the bots stay right above them), and testers found it far too weak:
  // twice as many rings since 2026-12-11, about 40 % above the bots' reference. Player feel outranks the bots here.
  // The tornado cloud must stand still to grow its funnel, which the bots do far more than players: testers found it
  // far too weak, so since 2026-12-14 its funnel is longer, wider and stronger, and since 2026-12-15 it grows about 30 %
  // sooner and stays full after Supercell: about a third above the reference (1.35, was 1.25). Owner, 2026-12-19: stronger
  // again – stage 0 as strong as stage 1 was, the stages scaled with it, and each lasts longer while moving (2.2).
  const target = (a: AvatarId) => (a === 'thundercell' ? 0.75 : a === 'swirlCloud' ? 1.4 : a === 'tornadoCloud' ? 2.2 : 1);
  it.each(avatars)('%s stays within 8 % of the rain cloud', (a) => {
    expect(Math.abs(balanceIndex(cloudDps(a), rain) / target(a) - 1)).toBeLessThan(0.08);
  }, 30000);
});
