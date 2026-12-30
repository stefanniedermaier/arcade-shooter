import type { CampaignId } from './campaigns';
import type { EnemyKind } from './enemies';

/**
 * Difficulty in one place (2026-12-09): the knobs that make a section easier or harder, for every campaign.
 *
 * The City is the reference. Its wave scripts (waves.ts) and enemy values (enemies.ts) were tuned in the playtests;
 * the other campaigns' sections are matched to the City section of the same number through `SECTION_TUNING`, so
 * that section 3 of the forest is about as hard as section 3 of the City. "As hard" is measured in the simulation by
 * `difficulty.report.test.ts` (`DIFFICULTY=1 npx vitest run src/game/difficulty.report.test.ts` prints the table):
 * - hit points: all the hit points (ice shells included) of the hostile enemies a section sends, flowers and animals not;
 * - enemy shots: how many shots the enemies fire, as the mean (geometric) of two runs: one where nothing is shot down
 *   (the threat the script holds) and one where a simple bot (the reference rain cloud, no cards) plays it (what is left
 *   of it; flowers, animals and coal lumps that soak up drops let the shooters live longer).
 * `difficulty.test.ts` keeps every campaign within a band around the City; after changing a wave script or an
 * enemy, recalibrate the factors below with the report.
 */

export interface SectionTuning {
  /** Hit points of the enemies the section's script sends (×). Enemies that others spit out keep theirs. */
  hp: number;
  /** Time between an enemy's volleys, lobs, glints and beams (×; above 1 they fire less often). */
  fire: number;
}

/** Global knobs on top of every section: all hit points, and the time between volleys of ordinary enemies. */
export const DIFFICULTY = {
  hp: 1,
  /** Ordinary enemies fire 20 % less often than their `fireInterval` says (owner, 2026-12-06); bosses keep their rhythm. */
  fire: 1.2,
};

const same: SectionTuning = { hp: 1, fire: 1 };

/**
 * Per campaign, sections 1 to 5, calibrated against the City on 2026-12-09 (see the report). Before, the other
 * campaigns fired 1.2 to 3.6 times as many shots as the City, most in sections 1 to 3: their drone-like shooters fire
 * every 1.6 s instead of 2.1 s, only the City's streams are thinned out, and flowers and animals soak up drops. The
 * starry night sent a quarter less hit points from section 3 on, the forest a third less in section 1.
 * `fire` also delays the first volley of the section's enemies. Hit points are rounded to tens per enemy, so a 10-point
 * enemy only changes from a knob of 0.5 or 1.5 on.
 */
export const SECTION_TUNING: Record<CampaignId, SectionTuning[]> = {
  city: [same, same, same, same, same],
  forest: [
    { hp: 1.45, fire: 2.6 },
    { hp: 1.2, fire: 3 },
    { hp: 1.05, fire: 3 },
    { hp: 1.15, fire: 1.9 },
    { hp: 1.15, fire: 1.95 },
  ],
  mountains: [
    { hp: 0.85, fire: 1.6 },
    { hp: 0.9, fire: 1.6 },
    { hp: 0.9, fire: 1.35 },
    { hp: 0.85, fire: 1 },
    { hp: 0.9, fire: 0.8 },
  ],
  ocean: [
    { hp: 1, fire: 1.8 },
    // fire 2.3 and 2.3 until 2026-12-26 (owner: more pressure in the ocean, plan 06)
    { hp: 0.8, fire: 2 },
    { hp: 1, fire: 1.8 },
    { hp: 1.05, fire: 1.45 },
    { hp: 1.15, fire: 1.35 },
  ],
  mine: [
    { hp: 1.05, fire: 1.75 },
    { hp: 1.15, fire: 1.35 },
    { hp: 1.3, fire: 1.35 },
    { hp: 1.2, fire: 0.9 },
    { hp: 1.25, fire: 0.95 },
  ],
  night: [
    { hp: 1.05, fire: 1.7 },
    { hp: 0.85, fire: 1.95 },
    // fire 1.8 / 1.25 / 1.15 until 2026-12-26 (owner: closer to the other worlds)
    { hp: 1.3, fire: 2.1 },
    { hp: 1.25, fire: 1.45 },
    { hp: 1.45, fire: 1.3 },
  ],
  // prairie (2026-12-12): calibrated like the others; its shooters fire seldom (spray cans 1.8 s, sprayers 4 s), so the
  // fire knob is below 1 – and the dust fronts shield the enemies on top of these numbers. Made a little easier on
  // 2026-12-13 (owner), for the dust's extra work: about 10 % fewer enemy shots than the City in every section, and
  // 10 % fewer hit points in sections 2 and 4 (hit points are rounded to tens, so the other sections cannot move by less).
  prairie: [
    { hp: 1, fire: 0.66 },
    { hp: 1.1, fire: 1.1 },
    // fire 1.06 / 0.72 / 0.6 until 2026-12-26 (owner: a third more shots than in the other worlds, they live long too)
    { hp: 1.5, fire: 1.2 },
    { hp: 1.46, fire: 0.9 },
    { hp: 1.51, fire: 0.8 },
  ],
};

/**
 * The difficulty levels (2026-12-13; "Einfach" since 2026-12-14): "Schwer" opens once every campaign's boss has been
 * beaten on "Normal" or "Schwer", "Einfach" is always open. "Extrem" (owner, 2026-12-28; plan 23) opens the same way after "Schwer".
 */
export type Difficulty = 'easy' | 'normal' | 'hard' | 'extreme';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'extreme'];
/** "Extrem" is "Schwer" and more: whatever "Schwer" changes holds on both. */
export const isHard = (d: Difficulty): boolean => d === 'hard' || d === 'extreme';

/**
 * What "Schwer" changes (owner, 2026-12-13: more enemy fire, more boss hit points, more small enemies):
 * - `fire`: time between the volleys of every enemy (×), so they fire a quarter more often (0.75 until 2026-12-15, then 0.65;
 *   owner and a tester, 2026-12-25: the screen was flooded with shots, 2.4 times as many as on "Normal");
 * - `hp`: hit points of the enemies a section's script sends (×; owner, 2026-12-15: with the thundercell the City's
 *   sections fell far too fast and easily – before, "Schwer" did not touch the enemies' hit points; owner, 2026-12-19:
 *   15 % less again, 1.4 → 1.19, with the 15 % more normal enemies it had become too much; bosses keep `bossHp`);
 * - `bossHp`: a boss takes this many times the damage to fall (parts and shields included);
 * - `bossPace`: a boss runs its attacks this much faster (its whole clock: patterns, gaps, phase timers; was 1.15);
 * - `extraEvery`: every `n`th small enemy of a wave script comes with a second one from the other side (every 2nd until 2026-12-25);
 * - `normalExtra`: this share of the normal enemies (the sturdier flyers, `isNormal` in waves.ts) comes with a second
 *   one from the other side too (owner, 2026-12-17: "15 % more normal enemies").
 */
export const HARD = { fire: 0.8, hp: 1.19, bossHp: 1.5, bossPace: 1.2, extraEvery: 3, extraDelay: 0.5, normalExtra: 0.15 };

/**
 * What "Extrem" adds to "Schwer" (owner, 2026-12-28; plan 23): a crowd of small enemies that never fire. They soak up the
 * cloud's shots, so the shooters live longer and fire more on their own; hit points and pace stay those of "Schwer".
 * - `crowd`: extra small, harmless ones per such enemy of the wave (1: twice as many), `early`: in waves 1 and 2, while a
 *   build is still small (owner, 2026-12-29);
 * - `cap`: with this many enemies on the field the crowd waits, the others come on time (for weak phones);
 * - `first`, `every`, `group`: at a boss or mid-boss a group of `group` comes every `every` s, the first after `first` s;
 * - `firstMid`: hit points of the first of its two mid-bosses, after wave 2, when a build is still small.
 */
export const EXTREME = { crowd: 1, early: 0.5, cap: 45, first: 5, every: 2.5, group: 4, firstMid: 0.75 };

/**
 * A campaign's own factor on top of `HARD` (owner, 2026-12-27: the prairie on "Schwer" 5–10 % easier; half of that taken
 * back 2026-12-30, on "Extrem" all of it, `EXTREME_EASE`): hit points of its
 * enemies, time between their volleys, and what its boss and mid-bosses take. "Normal" and the run modes keep theirs.
 * The ocean's enemies fire 11 % more often instead (owner, 2026-12-28: a little harder on "Schwer").
 */
export const HARD_EASE: Partial<Record<CampaignId, { hp: number; fire: number; bossHp: number }>> = { prairie: { hp: 0.965, fire: 1.04, bossHp: 0.96 }, ocean: { hp: 1, fire: 0.9, bossHp: 1 } };
/** The same on "Extrem", where it differs from "Schwer". */
export const EXTREME_EASE: typeof HARD_EASE = { prairie: { hp: 1, fire: 1, bossHp: 1 } };
const easeOf = (campaign: CampaignId, extreme: boolean) => (extreme ? EXTREME_EASE[campaign] : undefined) ?? HARD_EASE[campaign];
/** How many times the damage a boss or mid-boss of a campaign takes on "Schwer". */
export const hardBossHp = (campaign: CampaignId, extreme = false) => HARD.bossHp * (easeOf(campaign, extreme)?.bossHp ?? 1);

/**
 * "Schwer" swaps some shooters for enemies that do not fire (owner, 2026-12-26: fewer shots in the forest). The forest's ember
 * sprites fired three quarters of its shots – fans of three every 1.6 s, and the extra enemies brought a third more of them –
 * so wave 5 had twice the City's shots. Every extra `from` comes as `extraTo` instead, and of the script's own every
 * `every`th turns into the wave's kinds of `to` in turn. The number of enemies stays the same. With every 2nd one the forest
 * would hardly fire more than on "Normal". The prairie's spray cans, 45 % of the shots in its wave 5, give way to chaff swirls
 * the same way. The ocean goes the other way (owner, 2026-12-28: a little harder): its oil slicks never fire, and four fifths of
 * the hits came from the jelly bags alone, so every extra slick and every 4th other one comes as a jelly bag; only on
 * "Schwer", not in the world tour (`hardOnly`), which borrows the waves of "Schwer".
 */
export interface HardSwap { from: EnemyKind; extraTo: EnemyKind; every: number; to: EnemyKind[][]; hardOnly?: boolean }
export const HARD_SWAP: Partial<Record<CampaignId, HardSwap>> = {
  forest: {
    from: 'emberSprite',
    extraTo: 'barkBeetle',
    every: 3,
    // glass shards only from wave 3 on, where the forest brings them in
    to: [['barkBeetle'], ['barkBeetle'], ['glassShard', 'barkBeetle'], ['glassShard', 'barkBeetle'], ['glassShard', 'barkBeetle']],
  },
  ocean: {
    from: 'oilSlick',
    extraTo: 'jellyBag',
    every: 4,
    to: [['jellyBag'], ['jellyBag'], ['jellyBag'], ['jellyBag'], ['jellyBag']],
    hardOnly: true,
  },
  prairie: {
    from: 'sprayCan',
    extraTo: 'chaffSwirl',
    every: 3,
    to: [['chaffSwirl'], ['chaffSwirl'], ['chaffSwirl'], ['chaffSwirl'], ['chaffSwirl']],
  },
};

/**
 * What "Einfach" changes (owner, 2026-12-14: a little easier than "Normal", a few more coins, and a hit may restart
 * the section with what the run had at its start – PlayField's checkpoint):
 * - `fire`: time between the volleys of every enemy (×), so they fire about an eighth less often;
 * - `bossHp`: a boss falls after this share of its damage;
 * - `coins`: every section pays this many times its coins (elites' piles too).
 */
export const EASY = { fire: 1.15, bossHp: 0.9, coins: 1.2 };

/** The knobs of section `n` of a campaign, global ones included; the boss fight and anything past section 5 get the global ones. */
export function sectionTuning(campaign: CampaignId, n: number, hard = false, easy = false, extreme = false): SectionTuning {
  const s = SECTION_TUNING[campaign]?.[n - 1] ?? same;
  const ease = easeOf(campaign, extreme);
  return { hp: s.hp * DIFFICULTY.hp * (hard ? HARD.hp * (ease?.hp ?? 1) : 1), fire: s.fire * DIFFICULTY.fire * (hard ? HARD.fire * (ease?.fire ?? 1) : easy ? EASY.fire : 1) };
}

/**
 * City streams: every `n`th spawn of these kinds is left out (playtest 7: a bit fewer enemies; playtest 8: from section 2
 * on every 3rd, later sections were too busy). The other campaigns' scripts were written with fewer enemies in their streams.
 */
export const CITY_THINNED: EnemyKind[] = ['smogPuff', 'exhaustDrone', 'plasticBag', 'plasticBottle'];
export const CITY_THIN = [6, 3, 3, 3, 3];
