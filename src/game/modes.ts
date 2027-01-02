import { CAMPAIGNS, type CampaignId } from './campaigns';
import { CARDS, OVER_MAX, startCharge, type CardId, type Levels } from './cards';
import { ALL_AVATARS, type AvatarId } from './save';
import { priceOf } from './shop';
import { MID_OF, drawMid, midsOf, type MidKind } from './midboss';
import { GLITCH, MIX_FIRE, RANDOM_WAVES, SEED_MAX, companionsOf, isGlitch, newSeed, randomPlan, type GlitchId, type RandomMod, type RandomWave } from './randomizer';
import type { EnemyKind } from './enemies';
import type { World } from './sim';

/**
 * The two modes beyond the campaigns (plans 13 and 14, owner 2026-12-19): the world tour through all seven worlds and
 * the boss rush. A run of either mode crosses several worlds; one PlayField plays one world, and the run's state
 * (`RunState`) is handed from one to the next. Since 0.16.0 the Randomizer (`random`, plan 28): ten mixed waves, a PlayField each,
 * and a boss; what it draws comes from its seed (randomizer.ts).
 */
export type RunMode = 'tour' | 'rush' | 'random';
export const RUN_MODES: RunMode[] = ['tour', 'rush', 'random'];

/** One step of a run: a wave (`section` is the campaign's wave it plays), the mid-boss wave or the boss. */
export interface RunStep { kind: 'wave' | 'mid' | 'boss'; campaign: CampaignId; section: number }

/** The fixed order of the worlds, as the campaigns (plan 13: decided). */
export const TOUR_ORDER: CampaignId[] = [...CAMPAIGNS];
export const WORLDS = TOUR_ORDER.length;
/** A stage of the tour: waves 2 and 4, the mid-boss, wave 5, the boss (plan 13: three waves, the mid-boss always). */
export const TOUR_STAGE: Omit<RunStep, 'campaign'>[] = [
  { kind: 'wave', section: 2 },
  { kind: 'wave', section: 4 },
  { kind: 'mid', section: 3 },
  { kind: 'wave', section: 5 },
  { kind: 'boss', section: 6 },
];
/** The waves of a stage, for the counter "Welle 2/3" (the mid-boss wave counts as none). */
export const TOUR_WAVES = 3;
/** The rush: the seven mid-bosses, then the seven bosses, each in its world (plan 14). */
export const RUSH_STEPS: RunStep[] = [
  ...TOUR_ORDER.map((campaign): RunStep => ({ kind: 'mid', campaign, section: 3 })),
  ...TOUR_ORDER.map((campaign): RunStep => ({ kind: 'boss', campaign, section: 6 })),
];
export const FIGHTS = RUSH_STEPS.length;

/** What opens first when a world of a run starts: nothing, or the shop (a world change, the rush's start). */
export type RunOpening = 'none' | 'shop';

/** A weather modifier of the tour's later laps (plan 13). */
export type ModId = 'fog' | 'foehn' | 'heat' | 'acid' | 'smog' | 'thunder' | 'cold' | 'gold';
export const MODS: ModId[] = ['fog', 'foehn', 'heat', 'acid', 'smog', 'thunder', 'cold', 'gold'];
/** Worlds a modifier does not fit: the mine has its wind already, no lightning over the forest and the sea (their own
 * rule), no heat over the snow, no cold over the summer prairie. */
const MOD_UNFIT: Partial<Record<ModId, CampaignId[]>> = { foehn: ['mine'], thunder: ['forest', 'ocean'], heat: ['mountains'], cold: ['prairie'] };
export const modFits = (mod: ModId, campaign: CampaignId) => !MOD_UNFIT[mod]?.includes(campaign);
/** Modifier numbers (plan 13's table). */
export const FOG_RANGE = 220;
export const HEAT_SHOTS = 1.15;
export const HEAT_CHARGE = 1.2;
export const SMOG_EVERY = 8;
export const SMOG_SPEED = 110;
export const SMOG_H = 56;
export const SMOG_DAMAGE = 0.5;
export const THUNDER_EVERY = 12;
export const THUNDER_TELE = 1.1;
export const THUNDER_LIVE = 0.25;
export const THUNDER_W = 22;
export const THUNDER_DAMAGE = 120;
export const COLD_PACE = 0.85;
export const GOLD_VALUE = 1.5;
export const GOLD_LIFE = 5;

/** How many modifiers a world of lap `lap` draws: none in lap 1, one in lap 2, two from lap 3 on. */
export const modCount = (lap: number) => (lap <= 1 ? 0 : lap === 2 ? 1 : 2);
/**
 * The rush draws its weather from these (owner, 2026-12-20): Sauerregen and Goldregen work on waves and scattered coins,
 * and a rush fight has neither.
 */
export const RUSH_MODS: ModId[] = MODS.filter((m) => m !== 'acid' && m !== 'gold');
/** Draw the modifiers of a world or rush fight (`rush`: from `RUSH_MODS`); only ones that fit its campaign. */
export function pickMods(campaign: CampaignId, lap: number, random: () => number = Math.random, rush = false): ModId[] {
  const pool = (rush ? RUSH_MODS : MODS).filter((m) => modFits(m, campaign));
  const out: ModId[] = [];
  for (let i = 0; i < modCount(lap) && pool.length > 0; i++) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}

/**
 * What a run changes in a world (sim.ts reads it as `World.run`):
 * - `hp`: hit points of the enemies a wave sends (×, on top of the section's tuning);
 * - `bossHp`: a boss or mid-boss takes this many times the damage to fall;
 * - `pace`: bosses and mid-bosses run their attacks this much faster;
 * - `fire`: time between the volleys of the enemies (×; below 1 more often);
 * - `shotSpeed`: enemy shots fly this much faster;
 * - `minionHp`: hit points of what bosses and mid-bosses send (×);
 * - `extras`: waves send the extra enemies of "Schwer";
 * - `points`: points count this many times;
 * - `rush`: the world is a fight of the boss rush (no coins scattered, the reward is paid directly). The tornado's
 *   funnel dealt 80 % to bosses there from 2026-12-20 until the bonus pools of plan 16.
 */
export interface RunFactors { hp: number; bossHp: number; pace: number; fire: number; shotSpeed: number; minionHp: number; extras: boolean; points: number; rush: boolean; mods: ModId[]; mix?: RunMix }
/** What a world of the Randomizer needs on top: its modifiers, the section whose tuning its enemies take, its elite, who accompanies its (mid-)boss. */
export interface RunMix { glitch: GlitchId[]; section: number; elite: EnemyKind; companions: EnemyKind[] }

/** Points count ×1 in lap or pass 1, then ×1.5, ×2, … */
export const roundPoints = (round: number) => (round <= 1 ? 1 : 0.5 + 0.5 * round);

/**
 * Lap 1 of the tour: enemy and boss hit points of world k (×). Gentle since the run modes' rules (owner, 2026-12-21,
 * plan 16): card places, bonus pools and dearer levels keep the build from growing ×15 to ×30 over the lap, so the
 * enemies need not either. (First ×(1 + 0.12·(k − 1)) and ×(1 + 0.1·(k − 1)), when a build was complete by world 3 or 4.)
 */
export const TOUR_HP = [1, 1.6, 2.3, 3.2, 4.2, 5, 6.2];
/**
 * Lap 1 also fires more often from world 3 on and sends the extra enemies of "Schwer" from world 4 on (owner, 2026-12-27: it got
 * too easy soon; the build outgrew the enemies, most fell before they fired, and nothing but their hit points rose). Before,
 * both began with lap 2, and hit points ended at ×4.2. `TOUR_FIRE`: time between volleys (×).
 */
export const TOUR_FIRE = [1, 1, 0.95, 0.9, 0.85, 0.85, 0.8];
export const TOUR_EXTRAS_FROM = 3;
/** Mid-bosses take this much more on top of `TOUR_BOSS_HP` (owner, 2026-12-27: bots needed 99 s in world 1, 13 s in world 6). */
export const TOUR_MID_HP = [1, 1, 1.15, 1.3, 1.6, 1.9, 1.9];
export const LAP_MID_HP = 1.6;
/**
 * Boss hit points rise more gently than the waves' (owner, 2026-12-24: the fights lasted too long; bot runs put the late
 * bosses of lap 1 at 60 to 80 s with perfect aim, so 2 to 3 minutes for players). Until 0.12.0 up to ×3.6.
 */
export const TOUR_BOSS_HP = [1, 1.15, 1.35, 1.6, 1.85, 2.1, 2.4];
/**
 * Later laps go on from the end of lap 1: +4 % per world, ×1.25 enemy and ×1.15 boss hit points per further lap (bosses
 * ×1.3 until 0.12.0: card places and dearer levels hold the build back, and the bosses of lap 2 took the bots 90 to 150 s).
 */
export const LAP_WORLD = 0.04;
export const LAP_HP = 1.25;
export const LAP_BOSS_HP = 1.15;

/**
 * The tour (plans 13, 16): lap 1 along the tables above; laps 2, 3, … start where lap 1 ended, grow by
 * `LAP_WORLD` per world and multiply hit points by `LAP_HP` (bosses `LAP_BOSS_HP`) per lap, the time between volleys by 0.9 (down to
 * 0.6), with the extra enemies of "Schwer" in every world. `mid`: for the mid-boss wave.
 */
export function tourFactors(world: number, lap: number, mods: ModId[] = [], mid = false): RunFactors {
  const k = Math.min(Math.max(0, world), TOUR_HP.length - 1);
  const more = Math.max(0, lap - 1);
  const later = (table: number[], grow: number) => table[table.length - 1] * (1 + LAP_WORLD * world) * grow ** more;
  return {
    hp: more === 0 ? TOUR_HP[k] : later(TOUR_HP, LAP_HP),
    bossHp: (more === 0 ? TOUR_BOSS_HP[k] : later(TOUR_BOSS_HP, LAP_BOSS_HP)) * (!mid ? 1 : more === 0 ? TOUR_MID_HP[k] : LAP_MID_HP),
    pace: 1,
    fire: more === 0 ? TOUR_FIRE[k] : Math.max(0.6, TOUR_FIRE[TOUR_FIRE.length - 1] * 0.9 ** more),
    shotSpeed: 1,
    minionHp: 1,
    extras: lap >= 2 || world >= TOUR_EXTRAS_FROM,
    points: roundPoints(lap),
    rush: false,
    mods,
  };
}

/**
 * Hit points, pace and extras of a pass of the rush (plan 14's table). Boss hit points ×1.5 per pass since the run
 * modes' rules (plan 16: card places and bonus pools; the build no longer deals 15 to 57 times the damage of none).
 * From 2026-12-20 to plan 16 they doubled per pass.
 */
export const RUSH_PASS_HP = 1.5;
export function passFactors(pass: number): { hp: number; pace: number; shotSpeed: number; minionHp: number } {
  const hp = RUSH_PASS_HP ** (Math.max(1, pass) - 1);
  const pace = pass <= 1 ? 1 : pass === 2 ? 1.2 : Math.min(1.6, 1.35 + 0.1 * (pass - 3));
  return { hp, pace, shotSpeed: pass >= 2 ? 1.1 : 1, minionHp: pass >= 3 ? 2 : 1 };
}

/**
 * Every boss and mid-boss of the rush has this share of its hit points (owner, 2026-12-24: 14 fights a pass of 1 to 2
 * minutes each were too long; the bots took 30 to 65 s for a boss of pass 1).
 */
export const RUSH_BOSS_HP = 0.8;
/**
 * From pass 2 on the mid-bosses have this many times more hit points (owner, 2026-12-25: they fell too fast). In pass 1
 * they meet a build of a few cards, in pass 2 nearly the finished one; the bosses met it already. Bots: 16 → 26 s in pass 2,
 * as long as in pass 1.
 */
export const RUSH_MID_HP = 1.8;
/** Fight n (0-based) of pass `pass`: rising gently within its half, ×(1 + 0.05·(n − 1)), times the pass. */
export function rushFactors(fight: number, pass: number, mods: ModId[] = []): RunFactors {
  const p = passFactors(pass);
  const grow = 1 + 0.05 * (fight % WORLDS);
  const mid = pass >= 2 && fight < WORLDS ? RUSH_MID_HP : 1;
  return { hp: 1, bossHp: RUSH_BOSS_HP * grow * p.hp * mid, pace: p.pace, fire: 1, shotSpeed: p.shotSpeed, minionHp: p.minionHp, extras: false, points: roundPoints(pass), rush: true, mods };
}

// ---- The Randomizer (plan 28)

/** Its steps: the waves, then the boss. */
export const RANDOM_STEPS = RANDOM_WAVES + 1;
/**
 * Hit points of its bosses on top of "Extrem"'s: a mid-boss, and the boss at the end, which meets a build of ten shops instead of five.
 */
export const RANDOM_BOSS_HP = { mid: 1, boss: 1.3 };
/** The wave a run is in; at the boss the last one. */
export const randomWave = (r: Pick<RunState, 'seed' | 'at'>): RandomWave => randomPlan(r.seed).waves[Math.min(r.at, RANDOM_WAVES - 1)];
/** The modifiers of a step that do something there: a boss has no waves and no scattered coins, and not every weather fits its world. */
export function randomMods(r: Pick<RunState, 'seed' | 'at'>): RandomMod[] {
  const { mods } = randomWave(r);
  if (r.at < RANDOM_WAVES) return mods;
  const { boss } = randomPlan(r.seed);
  return mods.filter((m) => (isGlitch(m) ? m !== 'twins' && m !== 'crowd' : RUSH_MODS.includes(m) && modFits(m, boss)));
}
/** What the Randomizer changes in the world of its step, or in the mid-boss wave at its end. */
export function randomFactors(r: Pick<RunState, 'seed' | 'at'>, mid = false): RunFactors {
  const mods = randomMods(r);
  const boss = mid ? RANDOM_BOSS_HP.mid : r.at >= RANDOM_WAVES ? RANDOM_BOSS_HP.boss : 1;
  const wave = randomWave(r);
  const last = r.at >= RANDOM_WAVES;
  const fight = mid || last;
  return {
    hp: 1, bossHp: boss * (mods.includes('armour') ? GLITCH.armour : 1), pace: 1, fire: (fight ? 1 : MIX_FIRE) * (mods.includes('reload') ? GLITCH.reload : 1), shotSpeed: mods.includes('fastShots') ? GLITCH.fastShots : 1,
    minionHp: 1, extras: false, points: 1, rush: false, mods: mods.filter((m): m is ModId => !isGlitch(m)),
    mix: { glitch: mods.filter(isGlitch), section: wave.section, elite: wave.cast.elite[0], companions: last ? [] : companionsOf(wave) },
  };
}

/** Rush rewards (plan 14): coins after a mid-boss and after a boss, the coins to start with, par times for the time bonus. */
export const RUSH_COINS = { mid: 30, boss: 60, start: 120 };
/**
 * The fight rewards shrink in later passes (owner, 2026-12-20): ×0.75 in pass 2, ×0.5 from pass 3 – all cards cost about
 * 1850 coins, and at full pay the build was complete early in pass 3.
 */
export const rushCoinScale = (pass: number) => (pass <= 1 ? 1 : pass === 2 ? 0.75 : 0.5);
export const rushReward = (kind: 'mid' | 'boss', pass: number) => Math.round(RUSH_COINS[kind] * rushCoinScale(pass));
/**
 * The world tour pays this many coins for each boss, straight onto the counter (owner, 2026-12-20: a boss used to leave
 * nothing – its fight has no coin budget, and the world ends the moment it falls).
 */
export const TOUR_BOSS_COINS = 80;
/** The rush starts in the shop with this many free rerolls (owner, 2026-12-19: instead of a draft of three cards). */
export const RUSH_FREE_REROLLS = 2;
export const RUSH_PAR = { mid: 45, boss: 110 };
/** Time bonus: this many points per second below the par time (times the pass's points). */
export const TIME_BONUS = 20;
export const timeBonus = (kind: 'mid' | 'boss', seconds: number, pass: number) => Math.round(Math.max(0, RUSH_PAR[kind] - seconds) * TIME_BONUS * roundPoints(pass));

/** The state of a run, handed from world to world (and kept as the checkpoint). */
export interface RunState {
  mode: RunMode;
  avatar: AvatarId;
  /** Tour: the lap; rush: the pass (from 1). */
  round: number;
  /** Tour: the world (0 to 6); rush: the fight (0 to 13); Randomizer: the wave (0 to 9), 10 for the boss. */
  at: number;
  /** Tour: the step within the stage (0 to 4); rush: always 0. */
  step: number;
  levels: Levels;
  coins: number;
  score: number;
  kills: number;
  charge: number;
  kept: (CardId | null)[];
  /** The world's weather modifiers (tour). */
  mods: ModId[];
  /**
   * The mid-boss of every world in this lap or pass, in the worlds' order (owner, 2026-12-26: one of two, drawn). The next
   * lap brings the other seven, the one after it draws anew – so two rounds show all fourteen.
   */
  mids: MidKind[];
  /** Those of earlier laps (passes) that shall not come again yet: three laps bring all of a world's. */
  pastMids: MidKind[];
  /** Randomizer: the number everything it draws follows from; 0 in the other modes. */
  seed: number;
  /** Rush: seconds of fighting in this pass so far. */
  time: number;
  opening: RunOpening;
}

const drawMids = (random: () => number, beaten: readonly MidKind[], past: readonly MidKind[] = []) => TOUR_ORDER.map((c) => drawMid(c, beaten, random, past));
/** The mid-boss a run has in a world. */
export const runMid = (r: Pick<RunState, 'mids'>, campaign: CampaignId): MidKind => r.mids[TOUR_ORDER.indexOf(campaign)] ?? MID_OF[campaign];

/** A new run: the tour starts with wave A of the City, the rush in the shop with its start coins, the Randomizer with its first wave. */
export function newRun(mode: RunMode, avatar: AvatarId, beaten: readonly MidKind[] = [], random: () => number = Math.random): RunState {
  return { mode, avatar, round: 1, at: 0, step: 0, levels: {}, coins: mode === 'rush' ? RUSH_COINS.start : 0, score: 0, kills: 0, charge: startCharge(avatar), kept: [], mods: [], mids: drawMids(random, beaten), pastMids: [], seed: mode === 'random' ? newSeed(random) : 0, time: 0, opening: mode === 'rush' ? 'shop' : 'none' };
}

/**
 * The run takes what a world gathered: cards, coins, points, kills, the special's charge. Never the locked cards: they
 * change only when a shop closes – a fight without a shop wrote an empty list back and lost them (owner, 2026-12-25).
 */
export function gather(r: RunState, w: Pick<World, 'levels' | 'coins' | 'score' | 'kills' | 'special'>): void {
  r.levels = { ...w.levels };
  r.coins = w.coins;
  r.score = w.score;
  r.kills = w.kills;
  r.charge = w.special.charge;
}

/** The step the run is at. */
export function runStep(r: RunState): RunStep {
  if (r.mode === 'rush') return RUSH_STEPS[r.at];
  // a mixed wave has no world of its own: it plays by the City's rules (no wind, current or beams), its look is the rifts' (riftView.ts)
  if (r.mode === 'random') return r.at < RANDOM_WAVES ? { kind: 'wave', campaign: 'city', section: randomWave(r).section } : { kind: 'boss', campaign: randomPlan(r.seed).boss, section: 6 };
  return { ...TOUR_STAGE[r.step], campaign: TOUR_ORDER[r.at] };
}
export const runCampaign = (r: RunState): CampaignId => runStep(r).campaign;
export const runFactors = (r: RunState): RunFactors => (r.mode === 'random' ? randomFactors(r) : r.mode === 'rush' ? rushFactors(r.at, r.round, r.mods) : tourFactors(r.at, r.round, r.mods, runStep(r).kind === 'mid'));
/** Überladung's cap in this run (owner, 2026-12-27): five levels more with every lap of the tour; five in the rush. */
export const overMax = (r: Pick<RunState, 'mode' | 'round'>) => OVER_MAX * (r.mode === 'tour' ? r.round : 1);
/**
 * Card places of a run's build (owner, 2026-12-21, plan 16): a card takes one place at any level, Überladung none.
 * The tour starts with 5 and gains one per beaten boss (11 in world 7), then one per further lap; the rush starts with
 * 4 and gains one per fight, up to 10; the Randomizer starts with 5 and gains one every second wave, up to 10 at the boss.
 */
export const TOUR_SLOTS = 5;
export const RUSH_SLOTS = { start: 4, max: 10 };
export const RANDOM_SLOTS = { start: 5, max: 10 };
export function cardSlots(r: Pick<RunState, 'mode' | 'round' | 'at'>): number {
  if (r.mode === 'rush') return Math.min(RUSH_SLOTS.max, RUSH_SLOTS.start + (r.round - 1) * FIGHTS + r.at);
  if (r.mode === 'random') return Math.min(RANDOM_SLOTS.max, RANDOM_SLOTS.start + Math.floor(r.at / 2));
  return r.round <= 1 ? TOUR_SLOTS + r.at : TOUR_SLOTS + WORLDS - 1 + (r.round - 1);
}
/** The run modes' coins (plan 16): a wave pays this many (the campaigns 60), an elite this pile (the campaigns 20). */
export const RUN_COINS = { wave: 50, elite: 15 };
/** Coins left when a run ends count this many points each (plan 16). */
export const COIN_POINTS = 10;

/** The tour's wave number within the stage (1 to 3), 0 for the mid-boss and the boss. */
export function tourWave(step: number): number {
  return TOUR_STAGE[step]?.kind === 'wave' ? TOUR_STAGE.slice(0, step + 1).filter((s) => s.kind === 'wave').length : 0;
}
/** Worlds the tour has gone through, counted over laps (for the reroll fee: +1 coin per world). */
export const worldsPlayed = (r: RunState) => (r.round - 1) * WORLDS + r.at;

/**
 * The run moves on to the next world (tour) or fight (rush), after the boss or the fight fell. Returns the new state and
 * whether a lap or pass was finished by it (then the player chooses to go on or stop).
 */
export function advance(r: RunState, beaten: readonly MidKind[] = [], random: () => number = Math.random): { next: RunState; finished: boolean } {
  // the Randomizer has one pass: whoever beats its boss is done
  if (r.mode === 'random') return { next: { ...r, at: Math.min(RANDOM_WAVES, r.at + 1), step: 0, opening: 'shop' }, finished: r.at >= RANDOM_WAVES };
  const last = r.mode === 'rush' ? FIGHTS : WORLDS;
  const finished = r.at + 1 >= last;
  const round = finished ? r.round + 1 : r.round;
  const at = finished ? 0 : r.at + 1;
  // three rounds bring all three mid-bosses of a world; then it starts over, but never with the one that just was
  const shown = [...r.pastMids, ...r.mids];
  const all = TOUR_ORDER.every((c) => midsOf(c).every((k) => shown.includes(k)));
  const pastMids = !finished ? r.pastMids : all ? [] : shown;
  const mids = finished ? drawMids(random, beaten, all ? r.mids : shown) : r.mids;
  const next: RunState = { ...r, mids, pastMids, round, at, step: 0, opening: 'shop', mods: r.mode === 'tour' ? pickMods(TOUR_ORDER[at], round, random) : pickMods(RUSH_STEPS[at].campaign, round, random, true), time: finished ? 0 : r.time };
  return { next, finished };
}

/** The shop's sure rarity at the start of a world: the tour's world change an epic, the Randomizer's shop before the boss too; the rush's start a rare, a rare from
 * fight 7 on and an epic after the last fight of a pass. */
export function openingGuarantee(r: RunState): 'rare' | 'epic' | undefined {
  if (r.mode === 'tour') return 'epic';
  if (r.mode === 'random') return r.at >= RANDOM_WAVES ? 'epic' : randomPlan(r.seed).waves[r.at - 1]?.mid ? 'rare' : undefined;
  if (r.at === 0) return r.round > 1 ? 'epic' : 'rare';
  return r.at >= 6 ? 'rare' : undefined;
}

// ---- Checkpoint (validated like the rest of the save)

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, max: number, min = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : min);
const CARD_IDS = new Set<string>(CARDS.map((c) => c.id));

/** A stored run, whitelisted; null when it is not a run this app can continue. */
export function validateRun(raw: unknown): RunState | null {
  if (!isObj(raw) || !RUN_MODES.includes(raw.mode as RunMode) || !ALL_AVATARS.includes(raw.avatar as AvatarId)) return null;
  const mode = raw.mode as RunMode;
  const levels: Levels = {};
  const over = overMax({ mode, round: int(raw.round, 99, 1) });
  // Überladung over its cap and Glanz (plan 16, from a checkpoint of before) are paid back
  let refund = 0;
  if (isObj(raw.levels)) {
    for (const [id, lvl] of Object.entries(raw.levels)) {
      const def = CARDS.find((c) => c.id === id);
      const max = def?.overcharge && def.max ? over : def?.max ?? 0;
      if (def) levels[def.id] = int(lvl, max, 0);
      if (def?.overcharge) for (let l = max; l < int(lvl, 99, 0); l++) refund += priceOf(def, { [def.id]: l });
      if (!levels[id as CardId]) delete levels[id as CardId];
    }
  }
  const kept = Array.isArray(raw.kept) ? raw.kept.slice(0, 4).map((k) => (typeof k === 'string' && CARD_IDS.has(k) ? (k as CardId) : null)) : [];
  const mods = Array.isArray(raw.mods) ? raw.mods.filter((m): m is ModId => MODS.includes(m as ModId)).slice(0, 2) : [];
  // a checkpoint from before 2026-12-19 may still say 'draft': the rush's start is the shop now
  const opening = raw.opening === 'shop' || raw.opening === 'draft' ? 'shop' : 'none';
  return {
    mode,
    avatar: raw.avatar as AvatarId,
    round: int(raw.round, 99, 1),
    at: int(raw.at, (mode === 'random' ? RANDOM_STEPS : mode === 'rush' ? FIGHTS : WORLDS) - 1),
    step: mode !== 'tour' ? 0 : int(raw.step, TOUR_STAGE.length - 1),
    levels,
    coins: int(raw.coins, 1e6) + refund,
    score: int(raw.score, 1e10),
    kills: int(raw.kills, 1e7),
    charge: typeof raw.charge === 'number' && raw.charge >= 0 ? Math.min(4, raw.charge) : 0,
    kept,
    mods,
    // a run saved before 0.13.0 keeps the first mid-bosses
    pastMids: Array.isArray(raw.pastMids) ? TOUR_ORDER.flatMap((c) => midsOf(c).filter((k) => (raw.pastMids as unknown[]).includes(k))) : [],
    mids: TOUR_ORDER.map((c, i) => (Array.isArray(raw.mids) && midsOf(c).includes(raw.mids[i] as MidKind) ? (raw.mids[i] as MidKind) : MID_OF[c])),
    seed: mode === 'random' ? int(raw.seed, SEED_MAX, 1) : 0,
    time: typeof raw.time === 'number' && raw.time >= 0 ? Math.min(1e6, raw.time) : 0,
    opening,
  };
}

// ---- Records (per cloud)

/** The tour's record of a cloud: the furthest point (lap, world, wave), the best points, the first full pass. */
export interface TourRecord { lap: number; world: number; wave: number; best: number; done?: string }
/** The rush's record of a cloud: the furthest fight (pass, fight), the best points, the fastest full pass (seconds), the first full pass,
 * and how many passes were finished (since 0.12.2: the furthest fight alone does not tell whether it was won). */
export interface RushRecord { pass: number; fight: number; best: number; fastest?: number; done?: string; passes?: number }

/** The Randomizer's record of a cloud: the furthest wave (11: the boss), the best points, the first win, how many wins. */
export interface RandomRecord { wave: number; best: number; done?: string; wins?: number }

/** A position counts further when its lap, then world, then wave is higher. */
export const tourRank = (r: { lap: number; world: number; wave: number }) => r.lap * 1000 + r.world * 10 + r.wave;
export const rushRank = (r: { pass: number; fight: number }) => r.pass * 100 + r.fight;

/** Passes of the rush finished; a record from before 0.12.2 has no count, but whoever reached pass n finished n − 1. */
export const passesFinished = (r: RushRecord) => Math.max(r.passes ?? 0, r.pass - 1, r.done ? 1 : 0);
/** The furthest point is a finished pass or lap, nothing of the next one yet. */
export const passFinished = (r: RushRecord) => r.fight >= FIGHTS && passesFinished(r) >= r.pass;
export const tourLapFinished = (r: TourRecord) => r.world >= WORLDS && r.wave > TOUR_WAVES;
