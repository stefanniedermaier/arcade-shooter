import { CAMPAIGNS, type CampaignId } from './campaigns';
import { CARDS, type CardId, type Levels } from './cards';
import { ALL_AVATARS, type AvatarId } from './save';

/**
 * The two modes beyond the campaigns (plans 13 and 14, owner 2026-12-19): the world tour through all seven worlds and
 * the boss rush. A run of either mode crosses several worlds; one PlayField plays one world, and the run's state
 * (`RunState`) is handed from one to the next.
 */
export type RunMode = 'tour' | 'rush';
export const RUN_MODES: RunMode[] = ['tour', 'rush'];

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
 * - `rush`: the world is a fight of the boss rush (no coins scattered, the reward is paid directly; the tornado's funnel
 *   deals `RUSH_FUNNEL_BOSS` of its damage to bosses and mid-bosses).
 */
export interface RunFactors { hp: number; bossHp: number; pace: number; fire: number; shotSpeed: number; minionHp: number; extras: boolean; points: number; rush: boolean; mods: ModId[] }

/** Points count ×1 in lap or pass 1, then ×1.5, ×2, … */
export const roundPoints = (round: number) => (round <= 1 ? 1 : 0.5 + 0.5 * round);

/**
 * Lap 1 of the tour (plan 13): enemy hit points of world k (×). Steep at first and flatter later (owner, 2026-12-20,
 * after a video of world 5 with every card at its last level: the old ×(1 + 0.12·(k − 1)) let the build outgrow the
 * enemies – a bot's damage grows about ×4 to ×8 by world 2 and ×15 by world 4, when most builds are complete).
 */
export const TOUR_HP = [1, 2, 3, 4.2, 5.4, 6.6, 8];
/** Lap 1: boss and mid-boss hit points of world k (×). */
export const TOUR_BOSS_HP = [1, 1.9, 2.7, 3.2, 3.6, 4, 4.4];
/** Later laps go on from the end of lap 1: +4 % per world, and ×1.25 enemy and ×1.3 boss hit points per further lap. */
export const LAP_WORLD = 0.04;

/**
 * The tour (plan 13): lap 1 rises along `TOUR_HP` and `TOUR_BOSS_HP`; laps 2, 3, … start where lap 1 ended, grow
 * by `LAP_WORLD` per world and multiply hit points by 1.25 (bosses 1.3) per lap, the time between volleys by 0.9 (down
 * to 0.6), and add the extra enemies of "Schwer".
 */
export function tourFactors(world: number, lap: number, mods: ModId[] = []): RunFactors {
  const k = Math.min(world, TOUR_HP.length - 1);
  const more = Math.max(0, lap - 1);
  const later = (end: number, grow: number) => end * (1 + LAP_WORLD * world) * grow ** (more - 1);
  return {
    hp: more === 0 ? TOUR_HP[k] : later(TOUR_HP[TOUR_HP.length - 1], 1.25),
    bossHp: more === 0 ? TOUR_BOSS_HP[k] : later(TOUR_BOSS_HP[TOUR_BOSS_HP.length - 1], 1.3),
    pace: 1,
    fire: Math.max(0.6, 0.9 ** more),
    shotSpeed: 1,
    minionHp: 1,
    extras: lap >= 2,
    points: roundPoints(lap),
    rush: false,
    mods,
  };
}

/**
 * Hit points, pace and extras of a pass of the rush (plan 14's table). Boss hit points double per pass (owner,
 * 2026-12-20; they rose ×1.5, ×2.25, … before, and a full build deals 15 to 57 times the damage of none).
 */
export function passFactors(pass: number): { hp: number; pace: number; shotSpeed: number; minionHp: number } {
  const hp = 2 ** (Math.max(1, pass) - 1);
  const pace = pass <= 1 ? 1 : pass === 2 ? 1.2 : Math.min(1.6, 1.35 + 0.1 * (pass - 3));
  return { hp, pace, shotSpeed: pass >= 2 ? 1.1 : 1, minionHp: pass >= 3 ? 2 : 1 };
}

/** Fight n (0-based) of pass `pass`: rising gently within its half, ×(1 + 0.05·(n − 1)), times the pass. */
export function rushFactors(fight: number, pass: number, mods: ModId[] = []): RunFactors {
  const p = passFactors(pass);
  const grow = 1 + 0.05 * (fight % WORLDS);
  return { hp: 1, bossHp: grow * p.hp, pace: p.pace, fire: 1, shotSpeed: p.shotSpeed, minionHp: p.minionHp, extras: false, points: roundPoints(pass), rush: true, mods };
}

/** Rush rewards (plan 14): coins after a mid-boss and after a boss, the coins to start with, par times for the time bonus. */
export const RUSH_COINS = { mid: 30, boss: 60, start: 120 };
/**
 * The fight rewards shrink in later passes (owner, 2026-12-20): ×0.75 in pass 2, ×0.5 from pass 3 – all cards cost about
 * 1850 coins, and at full pay the build was complete early in pass 3.
 */
export const rushCoinScale = (pass: number) => (pass <= 1 ? 1 : pass === 2 ? 0.75 : 0.5);
export const rushReward = (kind: 'mid' | 'boss', pass: number) => Math.round(RUSH_COINS[kind] * rushCoinScale(pass));
/** The tornado's funnel deals this share of its damage to bosses and mid-bosses in the rush (owner, 2026-12-20: they stand
 * still, so the funnel stays at its top stage). */
export const RUSH_FUNNEL_BOSS = 0.8;
/**
 * The world tour pays this many coins for each boss, straight onto the counter (owner, 2026-12-20: a boss used to leave
 * nothing – its fight has no coin budget, and the world ends the moment it falls).
 */
export const TOUR_BOSS_COINS = 100;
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
  /** Tour: the world (0 to 6); rush: the fight (0 to 13). */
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
  /** Rush: seconds of fighting in this pass so far. */
  time: number;
  opening: RunOpening;
}

/** A new run: the tour starts with wave A of the City, the rush in the shop with its start coins. */
export function newRun(mode: RunMode, avatar: AvatarId): RunState {
  return { mode, avatar, round: 1, at: 0, step: 0, levels: {}, coins: mode === 'rush' ? RUSH_COINS.start : 0, score: 0, kills: 0, charge: 0, kept: [], mods: [], time: 0, opening: mode === 'rush' ? 'shop' : 'none' };
}

/** The step the run is at. */
export function runStep(r: RunState): RunStep {
  if (r.mode === 'rush') return RUSH_STEPS[r.at];
  return { ...TOUR_STAGE[r.step], campaign: TOUR_ORDER[r.at] };
}
export const runCampaign = (r: RunState): CampaignId => runStep(r).campaign;
export const runFactors = (r: RunState): RunFactors => (r.mode === 'rush' ? rushFactors(r.at, r.round, r.mods) : tourFactors(r.at, r.round, r.mods));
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
export function advance(r: RunState, random: () => number = Math.random): { next: RunState; finished: boolean } {
  const last = r.mode === 'rush' ? FIGHTS : WORLDS;
  const finished = r.at + 1 >= last;
  const round = finished ? r.round + 1 : r.round;
  const at = finished ? 0 : r.at + 1;
  const next: RunState = { ...r, round, at, step: 0, opening: 'shop', mods: r.mode === 'tour' ? pickMods(TOUR_ORDER[at], round, random) : pickMods(RUSH_STEPS[at].campaign, round, random, true), time: finished ? 0 : r.time };
  return { next, finished };
}

/** The shop's sure rarity at the start of a world: the tour's world change an epic; the rush's start a rare, a rare from
 * fight 7 on and an epic after the last fight of a pass. */
export function openingGuarantee(r: RunState): 'rare' | 'epic' | undefined {
  if (r.mode === 'tour') return 'epic';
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
  if (isObj(raw.levels)) {
    for (const [id, lvl] of Object.entries(raw.levels)) {
      const def = CARDS.find((c) => c.id === id);
      if (def) levels[def.id] = int(lvl, def.max, 0);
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
    at: int(raw.at, (mode === 'rush' ? FIGHTS : WORLDS) - 1),
    step: mode === 'rush' ? 0 : int(raw.step, TOUR_STAGE.length - 1),
    levels,
    coins: int(raw.coins, 1e6),
    score: int(raw.score, 1e10),
    kills: int(raw.kills, 1e7),
    charge: typeof raw.charge === 'number' && raw.charge >= 0 ? Math.min(2, raw.charge) : 0,
    kept,
    mods,
    time: typeof raw.time === 'number' && raw.time >= 0 ? Math.min(1e6, raw.time) : 0,
    opening,
  };
}

// ---- Records (per cloud)

/** The tour's record of a cloud: the furthest point (lap, world, wave), the best points, the first full pass. */
export interface TourRecord { lap: number; world: number; wave: number; best: number; done?: string }
/** The rush's record of a cloud: the furthest fight (pass, fight), the best points, the fastest full pass (seconds), the first full pass. */
export interface RushRecord { pass: number; fight: number; best: number; fastest?: number; done?: string }

/** A position counts further when its lap, then world, then wave is higher. */
export const tourRank = (r: { lap: number; world: number; wave: number }) => r.lap * 1000 + r.world * 10 + r.wave;
export const rushRank = (r: { pass: number; fight: number }) => r.pass * 100 + r.fight;
