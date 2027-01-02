import { CAMPAIGNS } from './campaigns';
import { CATALOGUE, SYNERGY_IDS, synergyRecipes, type CardId, type Levels, type SynergyId } from './cards';
import { MID_KINDS, type MidKind } from './midboss';
import { FIGHTS, MODS, RUSH_PAR, TOUR_WAVES, WORLDS, passesFinished, rushRank, tourRank, type ModId, type RunMode } from './modes';
import { ALL_AVATARS, beatenOnHard, load, today, write, type AvatarId, type SaveData } from './save';
import type { Difficulty } from './difficulty';
export { ROCK_TIME } from './sim';

/**
 * Achievements (plan 17, owner 2026-12-22): 39 visible goals in seven groups (*Wetterkundler* removed in 0.11.1; *Kein Taler
 * verloren*, *Reine Luft*, *Rostschutz* and the Rostwolke's mastery added in 0.12.0; *Zwischen den Fronten* in 0.13.0; 42 with
 * *Volles Blatt*, *Perfekter Sturm* and *Ruhe nach dem Sturm*, since 0.13.2 the second steps of three collections; 44 with the Mammatuswolke's mastery, 0.15.0; 47 with the Randomizer's two, 0.16.0). 25 of them follow from the save alone
 * (`derived`) and count retroactively; the others need what happened in a run (`RunEnd`). Five of them, or a number of
 * achievements, unlock the five newer clouds. Everything here is a pure function of the save and a run's end, except
 * `checkAchievements` and the `note…` helpers, which store the result.
 */
export type AchGroup = 'campaign' | 'master' | 'tour' | 'rush' | 'random' | 'skill' | 'collect';
export const ACH_GROUPS: AchGroup[] = ['campaign', 'master', 'tour', 'rush', 'random', 'skill', 'collect'];

/** The clouds before the achievements (the masteries and *Wolkenvielfalt* count them; the new ones come by achievements). */
export const OLD_CLOUDS: AvatarId[] = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud'];
export type MasterId = `master.${AvatarId}`;
export type AchId =
  | 'firstLight' | 'sevenLands' | 'firstHard' | 'hardBoiled' | 'extremeAll' | 'cloudVariety' | 'gentle' | 'rustProof'
  | MasterId
  | 'halfWorld' | 'onTheRoad' | 'secondLap' | 'travelLight'
  | 'halftime' | 'inTheBlood' | 'againstClock' | 'secondPass'
  | 'undisturbed' | 'testCard'
  | 'blitz' | 'noSpecial' | 'thrifty' | 'rock' | 'trio' | 'coinMountain' | 'everyCoin' | 'cleanSweep'
  | 'cardExpert' | 'fullDeck' | 'synergist' | 'perfectStorm' | 'weatherproof' | 'allMids' | 'afterStorm';

export interface AchDef {
  id: AchId;
  group: AchGroup;
  /** The cloud this key achievement unlocks. */
  key?: AvatarId;
  /** The mastery's cloud. */
  cloud?: AvatarId;
}

const master = (a: AvatarId): AchDef => ({ id: `master.${a}`, group: 'master', cloud: a });
export const ACHIEVEMENTS: AchDef[] = [
  { id: 'firstLight', group: 'campaign' },
  { id: 'sevenLands', group: 'campaign' },
  { id: 'firstHard', group: 'campaign' },
  { id: 'hardBoiled', group: 'campaign', key: 'acidCloud' },
  { id: 'extremeAll', group: 'campaign' },
  { id: 'cloudVariety', group: 'campaign' },
  { id: 'gentle', group: 'campaign' },
  { id: 'rustProof', group: 'campaign', key: 'rustCloud' },
  ...ALL_AVATARS.map(master),
  { id: 'halfWorld', group: 'tour' },
  { id: 'onTheRoad', group: 'tour', key: 'virgaCloud' },
  { id: 'secondLap', group: 'tour' },
  { id: 'travelLight', group: 'tour' },
  { id: 'halftime', group: 'rush' },
  { id: 'inTheBlood', group: 'rush', key: 'bloodSnowCloud' },
  { id: 'againstClock', group: 'rush' },
  { id: 'secondPass', group: 'rush' },
  { id: 'undisturbed', group: 'random' },
  { id: 'testCard', group: 'random' },
  { id: 'blitz', group: 'skill' },
  { id: 'noSpecial', group: 'skill', key: 'mammatusCloud' },
  { id: 'thrifty', group: 'skill' },
  { id: 'rock', group: 'skill' },
  { id: 'trio', group: 'skill', key: 'flockCloud' },
  { id: 'coinMountain', group: 'skill' },
  { id: 'everyCoin', group: 'skill' },
  { id: 'cleanSweep', group: 'skill' },
  { id: 'cardExpert', group: 'collect' },
  { id: 'fullDeck', group: 'collect' },
  { id: 'synergist', group: 'collect' },
  { id: 'perfectStorm', group: 'collect' },
  { id: 'weatherproof', group: 'collect' },
  { id: 'allMids', group: 'collect' },
  { id: 'afterStorm', group: 'collect' },
];
export const ACH_IDS = ACHIEVEMENTS.map((a) => a.id);
/**
 * Collections that build on each other are one achievement with steps (owner, 2026-12-27, 0.13.2). Every step keeps its id and
 * its date in the save and counts as one achievement towards the clouds; only the names and the overview put them together.
 */
export const ACH_STEPS: AchId[][] = [['hardBoiled', 'extremeAll'], ['cardExpert', 'fullDeck'], ['synergist', 'perfectStorm'], ['allMids', 'afterStorm']];
/** The steps of the achievement `id` belongs to; an achievement without steps is its only one. */
export const stepsOf = (id: AchId): AchId[] => ACH_STEPS.find((s) => s.includes(id)) ?? [id];
/** The step to show: the first one still open, else the last. */
export const currentStep = (id: AchId, d: SaveData): AchId => {
  const steps = stepsOf(id);
  return steps.find((s) => !d.achievements[s]) ?? steps[steps.length - 1];
};
export const isAchId = (v: unknown): v is AchId => typeof v === 'string' && (ACH_IDS as string[]).includes(v);

/** Route C (owner): each new cloud opens with its key achievement or with this many achievements. */
export const UNLOCK_BY: { cloud: AvatarId; key: AchId; count: number }[] = [
  { cloud: 'bloodSnowCloud', key: 'inTheBlood', count: 12 },
  { cloud: 'virgaCloud', key: 'onTheRoad', count: 18 },
  { cloud: 'acidCloud', key: 'hardBoiled', count: 24 },
  { cloud: 'rustCloud', key: 'rustProof', count: 30 },
  { cloud: 'mammatusCloud', key: 'noSpecial', count: 36 },
  { cloud: 'flockCloud', key: 'trio', count: 40 },
];
export const unlockRule = (cloud: AvatarId) => UNLOCK_BY.find((u) => u.cloud === cloud);

/** *Gegen die Uhr*: the sum of the rush's par times (7 × 45 s + 7 × 110 s = 18:05). */
export const CLOCK_PAR = (FIGHTS / 2) * (RUSH_PAR.mid + RUSH_PAR.boss);
/** *Blitzsieg*: a boss beaten in under this many seconds. */
export const BLITZ_TIME = 60;
/** *Sparfuchs*: a campaign won with at most this many cards bought. */
export const THRIFTY_CARDS = 3;
/** *Dreiklang*: synergies active at once in one run; *Münzberg*: coins held at once; *Mit leichtem Gepäck*: places used. */
export const TRIO = 3;
export const COIN_MOUNTAIN = 300;
export const LIGHT_PLACES = 6;
/** *Rostschutz*: campaigns won with the acid cloud. */
export const RUST_PROOF = 3;
/** *Testbild*: clouds that have beaten the Randomizer. */
export const TEST_CARD = 5;
const randomWins = (d: SaveData) => Object.values(d.random).filter((r) => r?.done).length;

/** Lap `lap` of the tour (or pass `pass` of the rush) was finished: its record reached past its last wave (fight). */
const lapDone = (d: SaveData, lap: number) => Object.values(d.tour).some((r) => r && (tourRank(r) >= tourRank({ lap, world: WORLDS, wave: TOUR_WAVES + 1 }) || (lap === 1 && !!r.done)));
const passDone = (d: SaveData, pass: number) => Object.values(d.rush).some((r) => r && passesFinished(r) >= pass);
const won = (d: SaveData, a?: AvatarId) => CAMPAIGNS.filter((c) => Object.keys(d.cleared[c] ?? {}).some((x) => !a || x === a)).length;
const wonHard = beatenOnHard;
const wonExtreme = (d: SaveData) => CAMPAIGNS.filter((c) => Object.keys(d.clearedExtreme[c] ?? {}).length > 0).length;

/**
 * *Kartenkenner* and *Synergetiker* ask only for what the start cloud and the seven campaign clouds can get (owner, 2026-12-27);
 * *Volles Blatt* and *Perfekter Sturm* for everything, the five clouds that achievements unlock included.
 */
/** Cards made after *Kartenkenner* was settled: only *Volles Blatt* asks for them, so no cloud gets harder to unlock (plan 25). */
const LATE_CARDS: CardId[] = ['closeCall', 'lowPass', 'overvoltage', 'bounty', 'swirlRing', 'windGust', 'lightCurtain', 'bloodFlakes', 'rustShower', 'pouchPour'];
export const CAMPAIGN_CARDS: CardId[] = CATALOGUE.filter((c) => !LATE_CARDS.includes(c.id)).filter((c) => !c.avatar || [c.avatar].flat().some((a) => OLD_CLOUDS.includes(a))).map((c) => c.id);
/** Likewise the synergies with a risk card (plan 25 §5): only *Perfekter Sturm* asks for them. */
const RISK = new Set(CATALOGUE.filter((c) => c.category === 'risk').map((c) => c.id));
export const CAMPAIGN_SYNERGIES: SynergyId[] = SYNERGY_IDS.filter((s) => synergyRecipes(s).some(([a, c]) => OLD_CLOUDS.includes(a) && !RISK.has(c)));
const ALL_CARDS: CardId[] = CATALOGUE.map((c) => c.id);
const have = <T>(all: readonly T[], seen: readonly T[]) => all.filter((x) => seen.includes(x)).length;

/** *Zwischen den Fronten*: this many different mid-bosses, no matter which (all there were when it was made). */
export const MANY_MIDS = 14;

/** Progress towards an achievement: [done, needed]; null where it cannot be counted (a single feat). */
export function progress(id: AchId, d: SaveData): [number, number] | null {
  if (id.startsWith('master.')) return [won(d, id.slice(7) as AvatarId), CAMPAIGNS.length];
  switch (id) {
    case 'sevenLands': return [won(d), CAMPAIGNS.length];
    case 'hardBoiled': return [wonHard(d), CAMPAIGNS.length];
    case 'extremeAll': return [wonExtreme(d), CAMPAIGNS.length];
    case 'cloudVariety': return [OLD_CLOUDS.filter((a) => won(d, a) > 0).length, OLD_CLOUDS.length];
    case 'rustProof': return [Math.min(RUST_PROOF, won(d, 'acidCloud')), RUST_PROOF];
    case 'halfWorld': return [Math.min(4, Math.max(0, ...Object.values(d.tour).map((r) => (r ? (r.lap > 1 ? 4 : r.world) : 0)))), 4];
    case 'onTheRoad': return [Math.min(WORLDS, Math.max(0, ...Object.values(d.tour).map((r) => (r ? (r.lap > 1 || r.done ? WORLDS : r.world - 1) : 0)))), WORLDS];
    case 'halftime': return [Math.min(FIGHTS / 2, Math.max(0, ...Object.values(d.rush).map((r) => (r ? (r.pass > 1 ? FIGHTS / 2 : r.fight - 1) : 0)))), FIGHTS / 2];
    case 'inTheBlood': return [Math.min(FIGHTS, Math.max(0, ...Object.values(d.rush).map((r) => (r ? (r.pass > 1 || r.done ? FIGHTS : r.fight - 1) : 0)))), FIGHTS];
    case 'testCard': return [Math.min(TEST_CARD, randomWins(d)), TEST_CARD];
    case 'cardExpert': return [have(CAMPAIGN_CARDS, d.seen.cards), CAMPAIGN_CARDS.length];
    case 'fullDeck': return [have(ALL_CARDS, d.seen.cards), ALL_CARDS.length];
    case 'synergist': return [have(CAMPAIGN_SYNERGIES, d.seen.synergies), CAMPAIGN_SYNERGIES.length];
    case 'perfectStorm': return [have(SYNERGY_IDS, d.seen.synergies), SYNERGY_IDS.length];
    case 'weatherproof': return [d.seen.mods.length, MODS.length];
    case 'allMids': return [Math.min(MANY_MIDS, d.seen.mids.length), MANY_MIDS];
    case 'afterStorm': return [d.seen.mids.length, MID_KINDS.length];
    default: return null;
  }
}

/**
 * Whether a card (*Kartenkenner*, then *Volles Blatt*) or synergy (*Synergetiker*, then *Perfekter Sturm*) still counts towards its
 * collection, for the shop's detail card: the first open achievement that asks for it; null once both are earned and for cards outside the catalogue (Überladung).
 */
export function collected(kind: 'card' | 'synergy', id: string, d: SaveData): { ach: AchId; has: boolean; done: number; total: number } | null {
  const seen: string[] = kind === 'card' ? d.seen.cards : d.seen.synergies;
  const steps: [AchId, string[]][] = kind === 'card' ? [['cardExpert', CAMPAIGN_CARDS], ['fullDeck', ALL_CARDS]] : [['synergist', CAMPAIGN_SYNERGIES], ['perfectStorm', SYNERGY_IDS]];
  const step = steps.find(([ach, all]) => !d.achievements[ach] && all.includes(id));
  return step ? { ach: step[0], has: seen.includes(id), done: have(step[1], seen), total: step[1].length } : null;
}

/** What the save alone proves (the retroactive achievements, and the collections once complete). */
export function derived(d: SaveData): AchId[] {
  const out: AchId[] = [];
  const add = (id: AchId, ok: boolean) => { if (ok) out.push(id); };
  add('firstLight', won(d) > 0);
  add('sevenLands', won(d) >= CAMPAIGNS.length);
  add('firstHard', wonHard(d) > 0);
  add('hardBoiled', wonHard(d) >= CAMPAIGNS.length);
  add('extremeAll', wonExtreme(d) >= CAMPAIGNS.length);
  add('cloudVariety', OLD_CLOUDS.every((a) => won(d, a) > 0));
  add('gentle', CAMPAIGNS.some((c) => Object.keys(d.clearedEasy[c] ?? {}).length > 0));
  add('rustProof', won(d, 'acidCloud') >= RUST_PROOF);
  for (const a of ALL_AVATARS) add(`master.${a}`, won(d, a) >= CAMPAIGNS.length);
  add('halfWorld', Object.values(d.tour).some((r) => r && tourRank(r) >= tourRank({ lap: 1, world: 4, wave: 1 })));
  add('onTheRoad', lapDone(d, 1));
  add('secondLap', lapDone(d, 2));
  add('halftime', Object.values(d.rush).some((r) => r && rushRank(r) >= rushRank({ pass: 1, fight: FIGHTS / 2 + 1 })));
  add('inTheBlood', passDone(d, 1));
  add('againstClock', Object.values(d.rush).some((r) => !!r?.fastest && r.fastest <= CLOCK_PAR));
  add('secondPass', passDone(d, 2));
  add('undisturbed', randomWins(d) > 0);
  add('testCard', randomWins(d) >= TEST_CARD);
  for (const id of ['cardExpert', 'fullDeck', 'synergist', 'perfectStorm'] as const) {
    const [done, total] = progress(id, d)!;
    add(id, done >= total);
  }
  add('weatherproof', MODS.every((m) => d.seen.mods.includes(m)));
  add('allMids', d.seen.mids.length >= MANY_MIDS);
  add('afterStorm', MID_KINDS.every((m) => d.seen.mids.includes(m)));
  return out;
}

/** What a run that ended (or a world of a run that was won) reports (plan 17). */
export interface RunEnd {
  mode: RunMode | 'campaign';
  avatar: AvatarId;
  difficulty?: Difficulty;
  /** A campaign boss fell in this world: its fight took `bossTime` s; the special was fired in it; Dauertief was owned. */
  bossWon?: boolean;
  bossTime?: number;
  specialUsed?: boolean;
  levels?: Levels;
  /** Cards bought in the campaign run so far. */
  cardsBought?: number;
  /** The run's most synergies at once, most coins at once. */
  synergies?: number;
  coins?: number;
  /** The tornado held stage 3 for ROCK_TIME s to a wave's end. */
  rock?: boolean;
  /** A campaign played from its first wave: coins that faded uncaught, enemies of the waves that got away. */
  fullCampaign?: boolean;
  lostCoins?: number;
  missed?: number;
  /** The tour's lap just finished (with this many card places used). */
  lapDone?: number;
  places?: number;
}

/** The achievements a run's end earns (besides the derived ones). */
export function fromRun(end: RunEnd): AchId[] {
  const out: AchId[] = [];
  const counts = end.mode === 'campaign' && end.difficulty !== 'easy';
  if (end.bossWon && counts && end.bossTime !== undefined && end.bossTime < BLITZ_TIME) out.push('blitz');
  if (end.bossWon && end.mode === 'campaign' && !end.specialUsed && !end.levels?.endlessRain) out.push('noSpecial');
  if (end.bossWon && end.mode === 'campaign' && (end.cardsBought ?? Infinity) <= THRIFTY_CARDS) out.push('thrifty');
  // Kein Taler verloren, Reine Luft (owner, 2026-12-24): a whole campaign won without losing a coin, without letting an
  // enemy of its waves get away
  const whole = end.bossWon && counts && end.fullCampaign;
  if (whole && end.lostCoins === 0) out.push('everyCoin');
  if (whole && end.missed === 0) out.push('cleanSweep');
  if (end.rock) out.push('rock');
  if ((end.synergies ?? 0) >= TRIO) out.push('trio');
  if ((end.coins ?? 0) >= COIN_MOUNTAIN) out.push('coinMountain');
  if (end.lapDone === 1 && (end.places ?? Infinity) <= LIGHT_PLACES) out.push('travelLight');
  return out;
}

export interface AchResult {
  /** Newly earned, in list order. */
  earned: AchId[];
  /** Clouds these unlocked. */
  clouds: AvatarId[];
}

/**
 * Adds what the save proves and what the run's end earns to `d.achievements` (dated today) and unlocks the clouds whose
 * key or count is reached. Changes `d` in place.
 */
export function evaluate(d: SaveData, end?: RunEnd, date = today()): AchResult {
  const now = new Set<AchId>([...derived(d), ...(end ? fromRun(end) : [])]);
  const earned = ACH_IDS.filter((id) => now.has(id) && !d.achievements[id]);
  for (const id of earned) d.achievements[id] = date;
  const count = Object.keys(d.achievements).length;
  const clouds: AvatarId[] = [];
  for (const u of UNLOCK_BY) {
    if (u.cloud in d.unlocked) continue;
    if (d.achievements[u.key] || count >= u.count) {
      d.unlocked[u.cloud] = date;
      clouds.push(u.cloud);
    }
  }
  return { earned, clouds };
}

/** Evaluate and store (the end of a run, the start page); a fresh save is never written for nothing. */
export function checkAchievements(end?: RunEnd): AchResult {
  const d = load();
  const r = evaluate(d, end);
  if (r.earned.length || r.clouds.length) write(d);
  return r;
}

/** Earned so far, and the count of all. */
export const achievementCount = (d: SaveData = load()) => ({ done: ACH_IDS.filter((id) => d.achievements[id]).length, total: ACH_IDS.length });

/** The way to a locked new cloud: its key's progress and the count's, for the cloud choice. */
export function unlockProgress(cloud: AvatarId, d: SaveData = load()): { key: AchId; keyProgress: [number, number] | null; count: [number, number] } | null {
  const u = unlockRule(cloud);
  if (!u) return null;
  return { key: u.key, keyProgress: progress(u.key, d), count: [achievementCount(d).done, u.count] };
}

const addSeen = <T extends string>(list: T[], items: T[]): boolean => {
  let changed = false;
  for (const i of items) if (!list.includes(i)) { list.push(i); changed = true; }
  return changed;
};
/** A card bought, synergies active, weather met, a mid-boss beaten: kept in `seen` (no message until the run ends). The save's `seen.guide`
 * is left from *Wetterkundler* (removed in 0.11.1, owner 2026-12-23) and no longer filled. */
export function noteSeen(part: { cards?: CardId[]; synergies?: SynergyId[]; mods?: ModId[]; mids?: MidKind[] }): void {
  const d = load();
  const changed = [
    addSeen(d.seen.cards, part.cards ?? []),
    addSeen(d.seen.synergies, part.synergies ?? []),
    addSeen(d.seen.mods, part.mods ?? []),
    addSeen(d.seen.mids, part.mids ?? []),
  ].some(Boolean);
  if (changed) write(d);
}

/**
 * The start page's check: a save from before the achievements is evaluated once and the number found is kept to be told
 * (`achNotice`); afterwards only what the save newly proves (an import) is added. Returns the notice still to show.
 */
export function startCheck(): number {
  const d = load();
  const first = d.achNotice < 0;
  const r = evaluate(d);
  if (first) d.achNotice = r.earned.length;
  if (first || r.earned.length || r.clouds.length) write(d);
  return d.achNotice;
}
/** The notice was shown. */
export function dismissNotice(): void {
  const d = load();
  if (d.achNotice === 0) return;
  d.achNotice = 0;
  write(d);
}

type Translate = (key: string, values?: Record<string, unknown>) => string;
/** An achievement's name: a mastery names its cloud, a step its achievement and which step it is. */
export function achName(t: Translate, id: AchId): string {
  if (id.startsWith('master.')) return t('ach.masterName', { cloud: t(`avatars.${id.slice(7)}`) });
  const steps = stepsOf(id);
  return steps.length > 1 ? t('ach.stepName', { name: t(`ach.names.${steps[0]}`), n: steps.indexOf(id) + 1 }) : t(`ach.names.${id}`);
}
/** The name of the whole achievement, whatever the step. */
export const achTitle = (t: Translate, id: AchId) => (stepsOf(id).length > 1 ? t(`ach.names.${stepsOf(id)[0]}`) : achName(t, id));
/** Its condition. */
export const achText = (t: Translate, id: AchId) => (id.startsWith('master.') ? t('ach.masterText', { cloud: t(`avatars.${id.slice(7)}`) }) : t(`ach.texts.${id}`));
