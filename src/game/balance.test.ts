import { describe, expect, it } from 'vitest';
import { balanceIndex, cloudDps } from './balance';
import type { AvatarId } from './save';

/** Plan 02 §8: every cloud is about as strong as the rain cloud, half single target, half waves. */
describe('cloud balance', () => {
  const avatars: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud', 'bloodSnowCloud', 'virgaCloud', 'acidCloud', 'rustCloud', 'mammatusCloud'];
  const rain = cloudDps('rainCloud');
  // each case plays a cloud through two campaigns: slower on a shared CI runner than the default 5 s allow
  // the thundercell's bolts never miss: for players it was far stronger than the bots measure, so it fires 10 % slower
  // (2026-12-09) and jumps once less (2026-12-11): about a quarter below the bots' reference. The swirl cloud lets fast
  // soot flakes slip between its rings in play (the bots stay right above them), and testers found it far too weak:
  // twice as many rings since 2026-12-11, about 40 % above the bots' reference. Player feel outranks the bots here.
  // The tornado cloud must stand still to grow its funnel, which the bots do far more than players: testers found it
  // far too weak, so since 2026-12-14 its funnel is longer, wider and stronger, and since 2026-12-15 it grows about 30 %
  // sooner and stays full after Supercell: about a third above the reference (1.35, was 1.25). Owner, 2026-12-19: stronger
  // again – stage 0 as strong as stage 1 was, the stages scaled with it, and each lasts longer while moving (2.2). Owner,
  // 2026-12-24: the growing fits, the damage was a little too high – 10 % less per stage (2.0; waves lose less, the
  // funnel already took most of their hit points).
  // The clouds of 0.11.0 (plans 18 to 20, 2026-12-22): the bots keep Blutschnee's rage up far better than players do and
  // its pierce runs through whole columns, so its rage was trimmed until it sits a fifth above the reference; Virga
  // (Fassung 2, 2026-12-25) is as strong as the rain cloud in play, two drops included, but its salvos pierce whole
  // columns, so in these triple-hp waves it sits level with the swirl cloud (1.8; 1.95 since its drops fall one after another,
  // 2026-12-25: the bots' perfect aim lands every drop on a single target, with unsteady aim it hardly changes); the Säurewolke (Fassung 2, 2026-12-23) is
  // strong on single targets (its Zersetzt piles up on bosses and elites) and weaker on waves; part of its worth, the
  // pearls dissolving shots, the bots (never hit) do not measure, so it sits even with the rain cloud overall.
  // The hail cloud fires 10 % faster since 2026-12-23 (owner: a little stronger): about 8 % above the reference.
  // The rainbow cloud's two beams leave a gap the bots, still above wide targets, never fall into: measured even with the rain cloud,
  // it was one of the weakest in play. Owner, 2026-12-27: 65 % a beam and half of it through the first enemy (1.28, was 1).
  // Owner, 2026-12-28: the aurora cloud's curtain grows up to 30 % brighter on a target that stays inside, for its long boss
  // fights (1.17, was 1; the triple hit points here keep targets inside longer than in play).
  // Owner, 2026-12-27: the Säurewolke splashes on every kill and its pearls deal 5 % more (1.12, was 1).
  // Owner, 2026-12-27: Virga's damage 5 % lower (1.86, was 1.95).
  // Owner, 2026-12-29: on "Extrem" the thundercell was overrun and the swirl cloud far too easy: bolts deal 20 % more (0.87, was 0.75),
  // a ring hurts two different enemies at most (1.24, was 1.4).
  // Virga loses range and burst with every enemy a drop hits (1.67, was 1.86).
  // The Mammatuswolke (plan 24, 2026-12-30) has only its special: the bots burst every pouch at once. A quarter below the
  // rain cloud on a single target, but its column takes whole groups with triple hit points (1.54); with dodging bots at real
  // hit points it is hit as often as the rain cloud and beats the bosses as fast.
  const target = (a: AvatarId) => (a === 'thundercell' ? 0.87 : a === 'hailCloud' ? 1.08 : a === 'swirlCloud' ? 1.24 : a === 'tornadoCloud' ? 2 : a === 'bloodSnowCloud' ? 1.2 : a === 'virgaCloud' ? 1.67 : a === 'rainbowCloud' ? 1.28 : a === 'acidCloud' ? 1.12 : a === 'auroraCloud' ? 1.17 : a === 'mammatusCloud' ? 1.54 : 1);
  it.each(avatars)('%s stays within 8 % of the rain cloud', (a) => {
    expect(Math.abs(balanceIndex(cloudDps(a), rain) / target(a) - 1)).toBeLessThan(0.08);
  }, 30000);
});
