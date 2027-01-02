import { CAMPAIGNS, type CampaignId } from './campaigns';
import { isHard, type Difficulty } from './difficulty';
import { CATALOGUE, SYNERGY_IDS, type CardId, type SynergyId } from './cards';
import { MID_KINDS, MID_OF, type MidKind } from './midboss';
import { MODS, RUN_MODES, TOUR_ORDER, TOUR_STAGE, passesFinished, rushRank, tourRank, validateRun, type ModId, type RunMode, type RandomRecord, type RunState, type RushRecord, type TourRecord } from './modes';
import { CREDIT_MAX, ENTRY, RANDOM_WAVES, TOKENS, TOKENS_MAX } from './randomizer';

/** The avatars a campaign boss can unlock; the rain cloud is always there (plan 01 §8). */
export type AvatarId = 'rainCloud' | 'thundercell' | 'rainbowCloud' | 'hailCloud' | 'swirlCloud' | 'gustCloud' | 'auroraCloud' | 'tornadoCloud' | 'bloodSnowCloud' | 'virgaCloud' | 'acidCloud' | 'rustCloud' | 'mammatusCloud' | 'flockCloud';
const UNLOCKABLE: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud', 'bloodSnowCloud', 'virgaCloud', 'acidCloud', 'rustCloud', 'mammatusCloud', 'flockCloud'];
export const ALL_AVATARS: AvatarId[] = ['rainCloud', ...UNLOCKABLE];
export type InputMode = 'touchpad' | 'joystick';
export type SaveLocale = 'de' | 'en';

/** Plan 09 §3: one versioned save in one key; this module is the only one that touches `localStorage`. */
export const SAVE_KEY = 'cumulo.save';
export const BACKUP_KEY = 'cumulo.save.backup';
/** Version 2 (2026-12-19): the world tour's and the boss rush's records and checkpoints (plans 13, 14). Version 3
 * (2026-12-22): achievements and what they count (plan 17). */
export const SAVE_VERSION = 3;
/** Import size limit in characters (plan 09 §3.3). */
export const MAX_IMPORT = 64 * 1024;
/** At most this many achievement entries are read from a save. */
const MAX_ACH = 64;

export interface A11y {
  reduceFlashing: boolean;
  reduceMotion: boolean;
  contrast: boolean;
  markers: boolean;
}

export interface SaveData {
  app: 'cumulo';
  version: number;
  /** Unlock dates; the rain cloud is implicit. */
  unlocked: Partial<Record<AvatarId, string>>;
  /** The difficulty last chosen in the campaign choice; "Schwer" only counts once it is open (`hardUnlocked`). */
  selected: { avatar: AvatarId; campaign: CampaignId; difficulty: Difficulty };
  settings: { input: InputMode; locale: SaveLocale | null; a11y: A11y; theme: ThemeMode; controls: Controls };
  /** Bosses beaten, per campaign and cloud: the date of the first win on "Normal" or "Schwer" (2026-12-10; older saves are filled from their runs). */
  cleared: Partial<Record<CampaignId, Partial<Record<AvatarId, string>>>>;
  /** The same for wins on "Schwer" (2026-12-13); a hard win counts in `cleared` too. The high-score lists were dropped then. */
  clearedHard: Partial<Record<CampaignId, Partial<Record<AvatarId, string>>>>;
  /** The same for wins on "Extrem" (2026-12-28, plan 23); they count in `clearedHard` and `cleared` too. */
  clearedExtreme: Partial<Record<CampaignId, Partial<Record<AvatarId, string>>>>;
  /** The same for wins on "Einfach" (2026-12-14); they are kept apart, so they do not open "Schwer". */
  clearedEasy: Partial<Record<CampaignId, Partial<Record<AvatarId, string>>>>;
  totals: { runs: number; bossesDefeated: number; points: number };
  /** The world tour's records per cloud (plan 13). */
  tour: Partial<Record<AvatarId, TourRecord>>;
  /** The boss rush's records per cloud (plan 14). */
  rush: Partial<Record<AvatarId, RushRecord>>;
  /** The Randomizer's records per cloud, and the tokens to enter it (plan 28). */
  random: Partial<Record<AvatarId, RandomRecord>>;
  tokens: number;
  /** One checkpoint per mode, taken after every shop; a hit deletes it. */
  resume: Partial<Record<RunMode, RunState>>;
  /** Achievements earned (plan 17): id → date. Ids are checked by achievements.ts; here only their shape. */
  achievements: Record<string, string>;
  /** What the collections count: cards bought, synergies reached, weather met, mid-bosses beaten, Weather Guide sections opened. */
  seen: { cards: CardId[]; synergies: SynergyId[]; mods: ModId[]; mids: MidKind[]; guide: string[] };
  /** Achievements the first evaluation found in an older save, still to be told; -1: not evaluated yet. */
  achNotice: number;
}

/** Colour theme of the menus (design concept B, 2026-12-09): follow the system or fixed light or dark. */
export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];
/** Control options (2026-12-09): the HUD mirrored for the left hand, a short vibration on hits and a ready special. */
export interface Controls {
  leftHanded: boolean;
  haptics: boolean;
  /** Mammatuswolke: empty the pouches on their own once this many are full (0: never; owner, 2026-12-30). */
  autoPour: number;
}
export const defaultControls = (): Controls => ({ leftHanded: false, haptics: true, autoPour: 0 });

export const defaultA11y = (): A11y => ({ reduceFlashing: false, reduceMotion: false, contrast: false, markers: false });

export function emptySave(): SaveData {
  return {
    app: 'cumulo',
    version: SAVE_VERSION,
    unlocked: {},
    selected: { avatar: 'rainCloud', campaign: 'city', difficulty: 'normal' },
    settings: { input: 'touchpad', locale: null, a11y: defaultA11y(), theme: 'system', controls: defaultControls() },
    cleared: {},
    clearedHard: {},
    clearedExtreme: {},
    clearedEasy: {},
    totals: { runs: 0, bossesDefeated: 0, points: 0 },
    tour: {},
    rush: {},
    random: {},
    tokens: 0,
    resume: {},
    achievements: {},
    seen: { cards: [], synergies: [], mods: [], mids: [], guide: [] },
    achNotice: 0,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, max = 1e9): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const date = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '1970-01-01');
export const today = () => new Date().toISOString().slice(0, 10);

/**
 * The mid-bosses a save from before 0.13.0 proves beaten: until then every world had only its first one. They came in worlds'
 * order in the tour and the rush; a win on Schwer counts from the day after they were released (0.8.0, 2026-12-19).
 */
function oldMids(d: SaveData): MidKind[] {
  const all = TOUR_ORDER.length;
  const mid = TOUR_STAGE.findIndex((s) => s.kind === 'mid');
  const done = Math.max(
    0,
    ...Object.values(d.rush).map((r) => (r.pass > 1 || r.done ? all : r.fight - 1)),
    ...Object.values(d.tour).map((r) => (r.lap > 1 || r.done ? all : r.world - 1)),
    ...Object.values(d.resume).map((r) => (r.round > 1 ? all : r.at + (r.mode === 'tour' && r.step > mid ? 1 : 0))),
  );
  return TOUR_ORDER.filter((c, i) => i < done || Object.values(d.clearedHard[c] ?? {}).some((day) => day > '2026-12-19')).map((c) => MID_OF[c]);
}

/** What the wins of a save from before the Randomizer are worth, once: each cloud's highest win per campaign, as far as `CREDIT_MAX`. */
export function tokenCredit(d: SaveData): number {
  let n = 0;
  for (const c of CAMPAIGNS) for (const a of ALL_AVATARS) {
    const l = clearedLevel(c, a, d);
    if (l) n += TOKENS[l];
  }
  return Math.min(CREDIT_MAX, n);
}

/** Whitelist everything: known ids and modes, numbers capped, lists cut; unknown fields are dropped (plan 09 §3.1). */
export function validate(raw: unknown): SaveData {
  const out = emptySave();
  if (!isObj(raw)) return out;
  if (isObj(raw.unlocked)) {
    for (const a of UNLOCKABLE) if (a in raw.unlocked) out.unlocked[a] = date(raw.unlocked[a]);
  }
  if (isObj(raw.selected)) {
    const { avatar, campaign, difficulty } = raw.selected;
    if (difficulty === 'extreme' || difficulty === 'hard' || difficulty === 'easy') out.selected.difficulty = difficulty;
    if (CAMPAIGNS.includes(campaign as CampaignId)) out.selected.campaign = campaign as CampaignId;
    if (avatar === 'rainCloud' || (UNLOCKABLE.includes(avatar as AvatarId) && (avatar as AvatarId) in out.unlocked)) out.selected.avatar = avatar as AvatarId;
  }
  if (isObj(raw.settings)) {
    const s = raw.settings;
    if (s.input === 'joystick') out.settings.input = 'joystick';
    if (s.locale === 'de' || s.locale === 'en') out.settings.locale = s.locale;
    if (isObj(s.a11y)) for (const k of Object.keys(out.settings.a11y) as (keyof A11y)[]) out.settings.a11y[k] = s.a11y[k] === true;
    if (THEME_MODES.includes(s.theme as ThemeMode)) out.settings.theme = s.theme as ThemeMode;
    if (isObj(s.controls)) {
      out.settings.controls.leftHanded = s.controls.leftHanded === true;
      out.settings.controls.haptics = s.controls.haptics !== false;
      out.settings.controls.autoPour = Math.min(3, num(s.controls.autoPour));
    }
  }
  const readCleared = (src: unknown, into: SaveData['cleared']) => {
    if (!isObj(src)) return;
    for (const c of CAMPAIGNS) {
      const per = src[c];
      if (!isObj(per)) continue;
      for (const a of ALL_AVATARS) if (a in per) (into[c] ??= {})[a] = date(per[a]);
    }
  };
  readCleared(raw.cleared, out.cleared);
  readCleared(raw.clearedHard, out.clearedHard);
  readCleared(raw.clearedExtreme, out.clearedExtreme);
  readCleared(raw.clearedEasy, out.clearedEasy);
  for (const c of CAMPAIGNS) for (const a of ALL_AVATARS) if (out.clearedExtreme[c]?.[a] && !out.clearedHard[c]?.[a]) (out.clearedHard[c] ??= {})[a] = out.clearedExtreme[c]![a]!;
  for (const c of CAMPAIGNS) for (const a of ALL_AVATARS) if (out.clearedHard[c]?.[a] && !out.cleared[c]?.[a]) (out.cleared[c] ??= {})[a] = out.clearedHard[c]![a]!;
  // saves from before 2026-12-10 kept only their high-score lists: a run there that reached the boss was a win
  if (isObj(raw.highscores)) {
    for (const c of CAMPAIGNS) {
      const perAvatar = raw.highscores[c];
      if (!isObj(perAvatar)) continue;
      for (const a of ALL_AVATARS) {
        const list = perAvatar[a];
        if (!Array.isArray(list) || out.cleared[c]?.[a]) continue;
        const won = list.filter((e) => isObj(e) && e.reached === 'boss').map((e) => date((e as Record<string, unknown>).date)).sort()[0];
        if (won) (out.cleared[c] ??= {})[a] = won;
      }
    }
  }
  if (isObj(raw.tour)) {
    for (const a of ALL_AVATARS) {
      const r = raw.tour[a];
      if (!isObj(r)) continue;
      out.tour[a] = { lap: Math.max(1, num(r.lap, 99)), world: Math.min(7, Math.max(1, num(r.world, 7))), wave: Math.min(5, num(r.wave, 5)), best: num(r.best, 1e10), ...(r.done ? { done: date(r.done) } : {}) };
    }
  }
  if (isObj(raw.rush)) {
    for (const a of ALL_AVATARS) {
      const r = raw.rush[a];
      if (!isObj(r)) continue;
      out.rush[a] = { pass: Math.max(1, num(r.pass, 99)), fight: Math.min(14, Math.max(1, num(r.fight, 14))), best: num(r.best, 1e10), ...(num(r.fastest, 1e6) ? { fastest: num(r.fastest, 1e6) } : {}), ...(r.done ? { done: date(r.done) } : {}), ...(num(r.passes, 99) ? { passes: num(r.passes, 99) } : {}) };
    }
  }
  if (isObj(raw.random)) {
    for (const a of ALL_AVATARS) {
      const r = raw.random[a];
      if (!isObj(r)) continue;
      out.random[a] = { wave: Math.min(RANDOM_WAVES + 1, Math.max(1, num(r.wave))), best: num(r.best, 1e10), ...(r.done ? { done: date(r.done), wins: Math.max(1, num(r.wins, 1e6)) } : {}) };
    }
  }
  // the first start with the Randomizer credits the wins so far
  out.tokens = typeof raw.tokens === 'number' ? num(raw.tokens, TOKENS_MAX) : tokenCredit(out);
  if (isObj(raw.resume)) {
    for (const m of RUN_MODES) {
      const run = validateRun(raw.resume[m]);
      if (run && run.mode === m) out.resume[m] = run;
    }
  }
  if (isObj(raw.totals)) out.totals = { runs: num(raw.totals.runs, 1e7), bossesDefeated: num(raw.totals.bossesDefeated, 1e7), points: num(raw.totals.points, 1e12) };
  // achievements (plan 17): a save from before them is evaluated once on the next start (achNotice -1)
  if (isObj(raw.achievements)) {
    for (const [k, v] of Object.entries(raw.achievements).slice(0, MAX_ACH)) if (/^[a-zA-Z]+(\.[a-zA-Z]+)?$/.test(k)) out.achievements[k] = date(v);
    out.achNotice = num(raw.achNotice, 99);
  } else out.achNotice = -1;
  if (isObj(raw.seen)) {
    const pick = <T extends string>(v: unknown, known: readonly T[]): T[] => (Array.isArray(v) ? known.filter((k) => v.includes(k)) : []);
    out.seen = {
      cards: pick(raw.seen.cards, CATALOGUE.map((c) => c.id)),
      synergies: pick(raw.seen.synergies, SYNERGY_IDS),
      mods: pick(raw.seen.mods, MODS),
      mids: pick(raw.seen.mids, MID_KINDS),
      guide: Array.isArray(raw.seen.guide) ? raw.seen.guide.filter((g): g is string => typeof g === 'string' && /^[a-z]{2,12}$/.test(g)).slice(0, 32) : [],
    };
  }
  if (!isObj(raw.seen) || !Array.isArray(raw.seen.mids)) out.seen.mids = oldMids(out);
  return out;
}

/** Bring an older save up to date; null for a newer version than this app knows (plan 09 §3.3). */
export function migrate(raw: unknown): SaveData | null {
  if (!isObj(raw)) return validate(null);
  const v = typeof raw.version === 'number' ? raw.version : 1;
  if (v > SAVE_VERSION) return null;
  return validate(raw);
}

/** The loose keys of the time before the versioned save: read once, then deleted (plan 09 §3.1). */
function readLegacy(): SaveData | null {
  const get = (k: string) => localStorage.getItem(k);
  const keys = ['cumulo.unlocked', 'cumulo.avatar', 'cumulo.campaign', 'cumulo.input'];
  const best = Object.keys(localStorage).filter((k) => k.startsWith('cumulo.best.'));
  if (!keys.some((k) => get(k) !== null) && best.length === 0) return null;
  const d = emptySave();
  try {
    const list: unknown = JSON.parse(get('cumulo.unlocked') ?? '[]');
    if (Array.isArray(list)) for (const a of UNLOCKABLE) if (list.includes(a)) d.unlocked[a] = today();
  } catch { /* broken legacy value: ignored */ }
  const av = get('cumulo.avatar') as AvatarId | null;
  if (av && av in d.unlocked) d.selected.avatar = av;
  const camp = get('cumulo.campaign') as CampaignId | null;
  if (camp && CAMPAIGNS.includes(camp)) d.selected.campaign = camp;
  if (get('cumulo.input') === 'joystick') d.settings.input = 'joystick';
  for (const k of [...keys, ...best]) localStorage.removeItem(k);
  return d;
}

/** The save of this device; a missing or broken one gives defaults and never throws. */
export function load(): SaveData {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (text !== null) return migrate(JSON.parse(text)) ?? emptySave();
    const legacy = readLegacy();
    if (legacy) {
      write(legacy);
      return legacy;
    }
  } catch { /* broken save: defaults */ }
  return emptySave();
}

export function write(d: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch { /* private mode or full storage: simply not remembered */ }
}

/** Change the save in place and store it. */
export function update(fn: (d: SaveData) => void): SaveData {
  const d = load();
  fn(d);
  write(d);
  return d;
}

// ---- Unlocks, selection, settings

export function loadUnlocked(): AvatarId[] {
  const u = load().unlocked;
  return ['rainCloud', ...UNLOCKABLE.filter((a) => a in u)];
}

/** Remember an unlocked avatar; returns true if it is new. */
export function unlock(id: AvatarId): boolean {
  if (id === 'rainCloud' || id in load().unlocked) return false;
  update((d) => { d.unlocked[id] = today(); });
  return true;
}

/** The avatar chosen last, if it is still unlocked. */
export const loadSelected = (): AvatarId => load().selected.avatar;
export const saveSelected = (id: AvatarId): void => { update((d) => { d.selected.avatar = id; }); };
export const loadCampaign = (): CampaignId => load().selected.campaign;
export const saveCampaign = (id: CampaignId): void => { update((d) => { d.selected.campaign = id; }); };
export const loadLocale = (): SaveLocale | null => load().settings.locale;
export const saveLocale = (l: SaveLocale): void => { update((d) => { d.settings.locale = l; }); };
export const loadInput = (): InputMode => load().settings.input;
export const saveInput = (m: InputMode): void => { update((d) => { d.settings.input = m; }); };
export const loadA11y = (): A11y => load().settings.a11y;
export const saveA11y = (a: A11y): void => { update((d) => { d.settings.a11y = { ...a }; }); };
export const loadTheme = (): ThemeMode => load().settings.theme;
export const saveTheme = (m: ThemeMode): void => { update((d) => { d.settings.theme = m; }); };
export const loadControls = (): Controls => load().settings.controls;
export const saveControls = (c: Controls): void => { update((d) => { d.settings.controls = { ...c }; }); };

// ---- Runs, wins and difficulty (plan 09 §2; the high-score lists were dropped on 2026-12-13)

/** Count a finished run; a win pays its tokens (`TOKENS`) and marks the campaign as beaten with this cloud, on "Schwer" also as beaten on hard, on "Extrem" on both; a win on "Einfach" only as beaten on easy. */
export function recordRun(campaign: CampaignId, avatar: AvatarId, points: number, won: boolean, difficulty: Difficulty = 'normal'): void {
  update((d) => {
    d.totals.runs++;
    d.totals.points += Math.max(0, Math.floor(points));
    if (!won) return;
    d.totals.bossesDefeated++;
    d.tokens = Math.min(TOKENS_MAX, d.tokens + TOKENS[difficulty]);
    if (difficulty === 'easy') {
      (d.clearedEasy[campaign] ??= {})[avatar] ??= today();
      return;
    }
    (d.cleared[campaign] ??= {})[avatar] ??= today();
    if (isHard(difficulty)) (d.clearedHard[campaign] ??= {})[avatar] ??= today();
    if (difficulty === 'extreme') (d.clearedExtreme[campaign] ??= {})[avatar] ??= today();
  });
}

const beatenAny = (d: SaveData, c: CampaignId, a: AvatarId) => !!(d.cleared[c]?.[a] || d.clearedEasy[c]?.[a]);
/** The clouds that have beaten a campaign's boss (any difficulty). */
export const clearedWith = (campaign: CampaignId): AvatarId[] => { const d = load(); return ALL_AVATARS.filter((a) => beatenAny(d, campaign, a)); };
/** The campaigns a cloud has beaten (any difficulty). */
export const clearedBy = (avatar: AvatarId): CampaignId[] => { const d = load(); return CAMPAIGNS.filter((c) => beatenAny(d, c, avatar)); };
/** The highest difficulty a cloud has beaten a campaign on, or null. */
export function clearedLevel(campaign: CampaignId, avatar: AvatarId, d: SaveData = load()): Difficulty | null {
  if (d.clearedExtreme[campaign]?.[avatar]) return 'extreme';
  if (d.clearedHard[campaign]?.[avatar]) return 'hard';
  if (d.cleared[campaign]?.[avatar]) return 'normal';
  return d.clearedEasy[campaign]?.[avatar] ? 'easy' : null;
}
/** Per cloud, the highest difficulty it has beaten a campaign on (read once, for a screen). */
export function clearedLevels(campaign: CampaignId): Partial<Record<AvatarId, Difficulty>> {
  const d = load();
  const out: Partial<Record<AvatarId, Difficulty>> = {};
  for (const a of ALL_AVATARS) {
    const l = clearedLevel(campaign, a, d);
    if (l) out[a] = l;
  }
  return out;
}

/** "Schwer" opens once every campaign's boss has been beaten at least once on "Normal" or "Schwer", with any cloud. */
export function hardUnlocked(d: SaveData = load()): boolean {
  return CAMPAIGNS.every((c) => Object.keys(d.cleared[c] ?? {}).length > 0);
}
/** The campaigns whose boss has been beaten on "Normal" or "Schwer" (what opens "Schwer"). */
export const beatenOnNormal = (d: SaveData = load()): number => CAMPAIGNS.filter((c) => Object.keys(d.cleared[c] ?? {}).length > 0).length;
/** The campaigns whose boss has been beaten on "Schwer" (or "Extrem"), with any cloud; all of them open "Extrem". */
export const beatenOnHard = (d: SaveData = load()): number => CAMPAIGNS.filter((c) => Object.keys(d.clearedHard[c] ?? {}).length > 0).length;
export const extremeUnlocked = (d: SaveData = load()): boolean => beatenOnHard(d) === CAMPAIGNS.length;
/** The difficulty of the next run: the one last chosen, "Schwer" and "Extrem" only while they are open. */
export function loadDifficulty(): Difficulty {
  const d = load();
  if (d.selected.difficulty === 'easy') return 'easy';
  if (d.selected.difficulty === 'extreme' && extremeUnlocked(d)) return 'extreme';
  return isHard(d.selected.difficulty) && hardUnlocked(d) ? 'hard' : 'normal';
}
export const saveDifficulty = (v: Difficulty): void => { update((d) => { d.selected.difficulty = v; }); };

// ---- World tour and boss rush (plans 13, 14)

/** Both modes open once every campaign's boss has fallen on "Normal" or "Schwer" (the same as "Schwer"). */
export const modesUnlocked = (d: SaveData = load()): boolean => hardUnlocked(d);
export const loadTourRecords = () => load().tour;
export const loadRushRecords = () => load().rush;

/**
 * A tour that ended (or a lap finished): the furthest point and the best points count if they beat the cloud's record;
 * `done` marks the first full pass. A run that ends is counted with the others.
 */
export function recordTour(avatar: AvatarId, at: { lap: number; world: number; wave: number }, points: number, done = false, ended = true): void {
  update((d) => {
    const old = d.tour[avatar];
    const further = !old || tourRank(at) > tourRank(old);
    d.tour[avatar] = { ...(further ? at : { lap: old.lap, world: old.world, wave: old.wave }), best: Math.max(old?.best ?? 0, Math.floor(points)), ...(old?.done || done ? { done: old?.done ?? today() } : {}) };
    if (ended) {
      d.totals.runs++;
      d.totals.points += Math.max(0, Math.floor(points));
    }
  });
}

/** The rush's record: furthest fight, best points; a full pass of pass 1 may set the fastest time; `done`: this pass is finished. */
export function recordRush(avatar: AvatarId, at: { pass: number; fight: number }, points: number, fastest?: number, done = false, ended = true): void {
  update((d) => {
    const old = d.rush[avatar];
    const further = !old || rushRank(at) > rushRank(old);
    const best = fastest && (!old?.fastest || fastest < old.fastest) ? Math.round(fastest) : old?.fastest;
    const passes = Math.max(old ? passesFinished(old) : 0, at.pass - 1, done ? at.pass : 0);
    d.rush[avatar] = { ...(further ? at : { pass: old.pass, fight: old.fight }), best: Math.max(old?.best ?? 0, Math.floor(points)), ...(best ? { fastest: best } : {}), ...(old?.done || done ? { done: old?.done ?? today() } : {}), ...(passes ? { passes } : {}) };
    if (ended) {
      d.totals.runs++;
      d.totals.points += Math.max(0, Math.floor(points));
    }
  });
}

export const loadResume = (mode: RunMode): RunState | null => load().resume[mode] ?? null;
export const saveResume = (run: RunState): void => { update((d) => { d.resume[run.mode] = { ...run, levels: { ...run.levels }, kept: [...run.kept], mods: [...run.mods] }; }); };
export const clearResume = (mode: RunMode): void => { update((d) => { delete d.resume[mode]; }); };

// ---- The Randomizer (plan 28)

export const loadTokens = (): number => load().tokens;
export const loadRandomRecords = () => load().random;
/** Pay the entry and keep the run's first checkpoint in the same write, so neither is stored without the other; false without enough tokens. */
export function enterRandom(run: RunState): boolean {
  const d = load();
  if (d.tokens < ENTRY) return false;
  d.tokens -= ENTRY;
  d.resume.random = run;
  write(d);
  return true;
}
/** A run of the Randomizer that ended at `wave` (11: the boss): a win pays the entry back and marks the cloud; its checkpoint goes. */
export function recordRandom(avatar: AvatarId, wave: number, points: number, won = false): void {
  update((d) => {
    const old = d.random[avatar];
    const done = old?.done ?? (won ? today() : undefined);
    d.random[avatar] = { wave: Math.max(old?.wave ?? 1, wave), best: Math.max(old?.best ?? 0, Math.floor(points)), ...(done ? { done, wins: (old?.wins ?? 0) + (won ? 1 : 0) } : {}) };
    if (won) d.tokens = Math.min(TOKENS_MAX, d.tokens + ENTRY);
    d.totals.runs++;
    d.totals.points += Math.max(0, Math.floor(points));
    delete d.resume.random;
  });
}

// ---- Export, import, delete (plan 09 §3.2 – §3.5)

/** The export file: the save plus the export date and the app version, pretty-printed. */
export function exportSave(appVersion: string): string {
  return JSON.stringify({ ...load(), exportedAt: new Date().toISOString(), appVersion }, null, 2);
}

export type ImportResult =
  | { ok: true; data: SaveData; summary: { clouds: AvatarId[]; cleared: number; runs: number; locale: SaveLocale | null } }
  | { ok: false; reason: 'tooLarge' | 'notJson' | 'notCumulo' | 'tooNew' };

/** Check an import before anything is replaced (size → JSON → app → version → whitelist). */
export function parseImport(text: string): ImportResult {
  if (text.length > MAX_IMPORT) return { ok: false, reason: 'tooLarge' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'notJson' };
  }
  if (!isObj(raw) || raw.app !== 'cumulo') return { ok: false, reason: 'notCumulo' };
  const data = migrate(raw);
  if (!data) return { ok: false, reason: 'tooNew' };
  const cleared = CAMPAIGNS.filter((c) => Object.keys(data.cleared[c] ?? {}).length > 0).length;
  return { ok: true, data, summary: { clouds: ['rainCloud', ...UNLOCKABLE.filter((a) => a in data.unlocked)], cleared, runs: data.totals.runs, locale: data.settings.locale } };
}

/** Replace the whole save; the old one stays as a backup until the next run starts. */
export function applyImport(data: SaveData): void {
  try {
    const old = localStorage.getItem(SAVE_KEY);
    if (old !== null) localStorage.setItem(BACKUP_KEY, old);
  } catch { /* no backup possible */ }
  write(data);
}

export const hasBackup = (): boolean => {
  try {
    return localStorage.getItem(BACKUP_KEY) !== null;
  } catch {
    return false;
  }
};

export function undoImport(): boolean {
  try {
    const b = localStorage.getItem(BACKUP_KEY);
    if (b === null) return false;
    localStorage.setItem(SAVE_KEY, b);
    localStorage.removeItem(BACKUP_KEY);
    return true;
  } catch {
    return false;
  }
}

export function dropBackup(): void {
  try {
    localStorage.removeItem(BACKUP_KEY);
  } catch { /* nothing to do */ }
}

/** Remove everything the game stored (the offline cache is no personal data and stays). */
export function deleteAll(): void {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('cumulo.')) localStorage.removeItem(k);
  } catch { /* nothing to do */ }
}

/** *What's new* (as in Riddles): the app version the player last saw the release notes of, in a key of its own. */
export const SEEN_KEY = 'cumulo.seenVersion';
export function loadSeenVersion(): string | null {
  try {
    const v = localStorage.getItem(SEEN_KEY);
    return v && /^\d+\.\d+\.\d+/.test(v) ? v : null;
  } catch {
    return null;
  }
}
export function saveSeenVersion(v: string): void {
  try {
    localStorage.setItem(SEEN_KEY, v);
  } catch { /* not remembered: the notes show again next time */ }
}
/** Nothing of this game is stored yet: a fresh install, with nothing "new" to tell. */
export function isFreshDevice(): boolean {
  try {
    return !Object.keys(localStorage).some((k) => k.startsWith('cumulo.') && k !== SEEN_KEY && k !== 'cumulo.playtest');
  } catch {
    return false;
  }
}
