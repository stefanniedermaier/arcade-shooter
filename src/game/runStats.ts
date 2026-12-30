import type { CardId, Levels } from './cards';
import type { CampaignId } from './campaigns';
import { ENEMY_DEFS, type EnemyKind } from './enemies';
import { FIELD_H, FIELD_W } from './field';
import type { AvatarId } from './save';
import type { Enemy, Shot, World } from './sim';

/**
 * Balancing statistics of a playtest run (plan 09 §13): damage by source, DPS, the enemies' lifetimes, coins and the
 * shop. Only playtest runs collect them (`World.log`); a normal run carries no log and pays nothing for it.
 */

/** Where damage comes from: the shot kinds and the other weapons and effects. */
export type DamageSource =
  | 'drop' | 'hail' | 'flake' | 'mist' | 'gust'
  | 'bolt' | 'beam' | 'ring' | 'curtain' | 'spark' | 'sunBeam' | 'whirlwind' | 'gale' | 'blast' | 'trail'
  | 'sunshower' | 'aftershower' | 'graupel' | 'seaSpray' | 'squall' | 'funnel' | 'snowDevil' | 'bflake' | 'scour' | 'avalanche' | 'splash' | 'pellets' | 'bead' | 'rustSplash' | 'virga' | 'acid' | 'dry' | 'pour' | 'swirlRing' | 'windGust' | 'lightCurtain' | 'bloodFlakes' | 'rustShower' | 'pouchPour' | 'rust' | 'colourPlay' | 'other';

export interface SourceStats {
  /** Damage that came off hit points (overkill not counted). */
  damage: number;
  /** Damage rolled, overkill included. */
  rolled: number;
  hits: number;
  /** Hits whose damage roll came up empty. */
  empty: number;
  /** Damage to ice shells (not counted in `damage`). */
  ice: number;
  /** Damage to the boss. */
  boss: number;
}

export interface EnemyStats {
  spawned: number;
  killed: number;
  /** Flowers and animals that opened or were freed (not a kill). */
  saved: number;
  /** Left the field alive, or ended on their own (lifetime, fell back into the pit). */
  escaped: number;
  /** Seconds from first being visible to the end, summed over the killed ones and over the escaped ones. */
  lifeKilled: number;
  lifeEscaped: number;
  /** Damage taken (overkill not counted). */
  damageTaken: number;
}

export interface SectionStats {
  section: number | 'boss';
  /** Seconds played. */
  time: number;
  damage: number;
  dps: number;
  kills: number;
  coinsCollected: number;
  result: 'cleared' | 'dead' | 'won';
}

export interface ShopVisit {
  /** The section that was just cleared. */
  after: number;
  coinsBefore: number;
  bought: { id: CardId; rarity: string; price: number; level: number }[];
  rerolls: number;
  rerollCoins: number;
  /** Times the shop was bought empty and filled itself again for free (since 2026-12-09; missing in older logs). */
  refills?: number;
  locked: CardId[];
  coinsAfter: number;
}

export interface RunLog {
  version: string;
  startedAt: string;
  campaign: CampaignId;
  avatar: AvatarId;
  startSection: number;
  bossTest: boolean;
  options: { god: boolean; charged: boolean };
  startLevels: Levels;
  /** Seconds of the run played when each card was first held (start cards: 0). */
  cardsAt: Partial<Record<CardId, number>>;
  /** Seconds played over every section. */
  time: number;
  sources: Partial<Record<DamageSource, SourceStats>>;
  enemies: Partial<Record<EnemyKind, EnemyStats>>;
  sections: SectionStats[];
  shops: ShopVisit[];
  coins: { dropped: number; collected: number; expired: number; spent: number };
  /** Shots that left the field without hitting anything, by kind. */
  missed: Partial<Record<DamageSource, number>>;
  specials: number;
  result?: 'dead' | 'won';
  /** What ended the run. */
  death?: { cause: string; section: number | 'boss'; time: number };
  score: number;
  kills: number;
  levels: Levels;
  /** Bookkeeping of the running section (not exported). */
  _section?: { damage: number; kills: number; coins: number };
}

export function createLog(o: { version: string; campaign: CampaignId; avatar: AvatarId; startSection: number; bossTest: boolean; god: boolean; charged: boolean; levels: Levels }): RunLog {
  return {
    version: o.version,
    startedAt: new Date().toISOString(),
    campaign: o.campaign,
    avatar: o.avatar,
    startSection: o.startSection,
    bossTest: o.bossTest,
    options: { god: o.god, charged: o.charged },
    startLevels: { ...o.levels },
    cardsAt: Object.fromEntries(Object.keys(o.levels).map((id) => [id, 0])),
    time: 0,
    sources: {},
    enemies: {},
    sections: [],
    shops: [],
    coins: { dropped: 0, collected: 0, expired: 0, spent: 0 },
    missed: {},
    specials: 0,
    score: 0,
    kills: 0,
    levels: { ...o.levels },
  };
}

const src = (log: RunLog, s: DamageSource): SourceStats => (log.sources[s] ??= { damage: 0, rolled: 0, hits: 0, empty: 0, ice: 0, boss: 0 });
const foe = (log: RunLog, k: EnemyKind): EnemyStats => (log.enemies[k] ??= { spawned: 0, killed: 0, saved: 0, escaped: 0, lifeKilled: 0, lifeEscaped: 0, damageTaken: 0 });
const section = (log: RunLog) => (log._section ??= { damage: 0, kills: 0, coins: 0 });

/** A hit on an enemy: `dealt` came off its hit points (at most `hpBefore`). */
export function logHit(w: World, e: Enemy, dealt: number, hpBefore: number): void {
  const log = w.log!;
  const s = src(log, w.src);
  const done = Math.max(0, Math.min(dealt, hpBefore));
  s.hits++;
  s.rolled += dealt;
  s.damage += done;
  if (dealt <= 0) s.empty++;
  foe(log, e.kind).damageTaken += done;
  section(log).damage += done;
}

/** A hit on an ice shell. */
export function logIce(w: World, chip: number): void {
  const s = src(w.log!, w.src);
  s.hits++;
  s.rolled += chip;
  s.ice += chip;
  if (chip <= 0) s.empty++;
}

/** A hit on a boss zone. */
export function logBoss(w: World, dmg: number): void {
  const s = src(w.log!, w.src);
  s.hits++;
  s.rolled += dmg;
  s.damage += dmg;
  s.boss += dmg;
  if (dmg <= 0) s.empty++;
  section(w.log!).damage += dmg;
}

/** Seen once per frame: new enemies are counted, and an enemy's clock starts once it is visible. */
export function logEnemies(w: World): void {
  const log = w.log!;
  for (const e of w.enemies) {
    if (!e.logged) {
      e.logged = true;
      foe(log, e.kind).spawned++;
    }
    if (e.seenAt === undefined && e.y - e.r < FIELD_H) e.seenAt = w.time;
  }
}

/** Before the enemies that are done are removed: killed, saved or escaped, and for how long they were on screen. */
export function logGone(w: World): void {
  const log = w.log!;
  for (const e of w.enemies) {
    const out = e.y <= -e.r - 10 || e.x <= -60 || e.x >= FIELD_W + 60;
    if (e.hp > 0 && !out) continue;
    const f = foe(log, e.kind);
    const life = e.seenAt === undefined ? 0 : w.time - e.seenAt;
    if (e.end === 'kill') {
      f.killed++;
      f.lifeKilled += life;
      section(log).kills++;
    } else if (e.end === 'saved') f.saved++;
    else {
      f.escaped++;
      f.lifeEscaped += life;
    }
  }
}

/** Shots that leave the field having hit nothing. */
export function logMisses(w: World, gone: Shot[]): void {
  for (const sh of gone) {
    if ((sh.hit?.size ?? 0) > 0) continue;
    const k: DamageSource = sh.src ?? sh.kind ?? 'drop';
    w.log!.missed[k] = (w.log!.missed[k] ?? 0) + 1;
  }
}

export function logCoins(w: World, what: 'dropped' | 'collected' | 'expired', n: number): void {
  w.log!.coins[what] += n;
  if (what === 'collected') section(w.log!).coins += n;
}

/** The shop after section `after` opened with `coins`. */
export function logShopOpen(log: RunLog, after: number, coins: number): void {
  log.shops.push({ after, coinsBefore: coins, bought: [], rerolls: 0, rerollCoins: 0, locked: [], coinsAfter: coins });
}

/** A card bought in the open shop, at `level` after buying. */
export function logBuy(log: RunLog, card: { id: CardId; rarity: string }, price: number, level: number): void {
  log.cardsAt[card.id] ??= log.time;
  log.shops.at(-1)?.bought.push({ id: card.id, rarity: card.rarity, price, level });
  log.coins.spent += price;
}

/** The shop was bought empty and filled itself again for free. */
export function logRefill(log: RunLog): void {
  const visit = log.shops.at(-1);
  if (visit) visit.refills = (visit.refills ?? 0) + 1;
}

export function logReroll(log: RunLog, price: number): void {
  const visit = log.shops.at(-1);
  if (visit) {
    visit.rerolls++;
    visit.rerollCoins += price;
  }
  log.coins.spent += price;
}

export function logShopLeave(log: RunLog, locked: CardId[], coins: number): void {
  const visit = log.shops.at(-1);
  if (visit) {
    visit.locked = locked;
    visit.coinsAfter = coins;
  }
}

/** The section ended (cleared, lost or won). */
export function logSectionEnd(w: World): void {
  const log = w.log!;
  const s = section(log);
  const result = w.status === 'cleared' ? 'cleared' : w.status === 'won' ? 'won' : 'dead';
  log.sections.push({ section: w.boss ? 'boss' : w.section, time: round(w.time), damage: round(s.damage), dps: round(w.time > 0 ? s.damage / w.time : 0), kills: s.kills, coinsCollected: s.coins, result });
  log.time += w.time;
  log._section = undefined;
  log.score = w.score;
  log.kills = w.kills;
  log.levels = { ...w.levels };
  if (result !== 'cleared') log.result = result;
}

export function logDeath(w: World, cause: string): void {
  if (w.log && !w.log.death) w.log.death = { cause, section: w.boss ? 'boss' : w.section, time: round(w.time) };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** The derived figures for display and export: totals, DPS and shares per source, average lifetimes per enemy. */
export function summarize(log: RunLog) {
  const time = log.time || 1;
  const total = Object.values(log.sources).reduce((sum, s) => sum + s.damage, 0);
  const sources = Object.entries(log.sources)
    .map(([id, s]) => ({ id, damage: round(s.damage), dps: round(s.damage / time), share: round(total > 0 ? s.damage / total : 0), hits: s.hits, empty: s.empty, emptyShare: round(s.hits > 0 ? s.empty / s.hits : 0), perHit: round(s.hits > 0 ? s.rolled / s.hits : 0), overkill: round(s.rolled - s.damage - s.ice), ice: round(s.ice), boss: round(s.boss), missed: log.missed[id as DamageSource] ?? 0 }))
    .sort((a, b) => b.damage - a.damage);
  const enemies = Object.entries(log.enemies)
    .map(([id, e]) => ({ id, hp: ENEMY_DEFS[id as EnemyKind].hp, spawned: e.spawned, killed: e.killed, saved: e.saved, escaped: e.escaped, killRate: round(e.spawned > 0 ? e.killed / e.spawned : 0), avgLifeKilled: round(e.killed > 0 ? e.lifeKilled / e.killed : 0), avgLifeEscaped: round(e.escaped > 0 ? e.lifeEscaped / e.escaped : 0), damageTaken: round(e.damageTaken) }))
    .sort((a, b) => b.spawned - a.spawned);
  return {
    time: round(log.time),
    damage: round(total),
    dps: round(total / time),
    sources,
    enemies,
    bought: log.shops.flatMap((s) => s.bought),
    cards: cardValues(log),
  };
}

/**
 * The damage sources that only a card adds, so a card's damage can be told apart. Hail and lightning are also the hail
 * cloud's and the thundercell's own weapons: there they belong to no card.
 */
const CARD_SOURCES: Partial<Record<DamageSource, CardId>> = {
  sunBeam: 'sunBehind', blast: 'heatStorm', spark: 'charged', flake: 'snowFlurry', whirlwind: 'whirlwind', trail: 'afterimage',
  gale: 'galeWarning', aftershower: 'aftershower', graupel: 'graupel', seaSpray: 'seaSpray', mist: 'drizzleVeil', hail: 'hailShower', pellets: 'icePellets',
  bolt: 'heatLightning', acid: 'acidShower', dry: 'dryShower',
  swirlRing: 'swirlRing', windGust: 'windGust', lightCurtain: 'lightCurtain', bloodFlakes: 'bloodFlakes', rustShower: 'rustShower', pouchPour: 'pouchPour',
};
const OWN_WEAPON: Partial<Record<DamageSource, AvatarId>> = { hail: 'hailCloud', bolt: 'thundercell' };

/**
 * Every card held at the end with the seconds it was held, and for cards with a damage source of their own the damage and
 * DPS since it was bought (a card bought late is not diluted by the time before). Cards that only change numbers (more
 * damage, faster fire) have no source of their own: their effect shows in the other sources.
 */
function cardValues(log: RunLog) {
  return Object.entries(log.levels).map(([id, level]) => {
    const since = log.cardsAt[id as CardId] ?? 0;
    const held = Math.max(0, log.time - since);
    const sources = (Object.entries(CARD_SOURCES) as [DamageSource, CardId][]).filter(([s, c]) => c === id && OWN_WEAPON[s] !== log.avatar && log.sources[s]).map(([s]) => s);
    const damage = sources.reduce((sum, s) => sum + log.sources[s]!.damage, 0);
    const own = (Object.entries(CARD_SOURCES) as [DamageSource, CardId][]).some(([s, c]) => c === id && OWN_WEAPON[s] !== log.avatar);
    return { id, level, since: round(since), held: round(held), damage: own ? round(damage) : null, dps: own ? round(held > 0 ? damage / held : 0) : null };
  });
}

/** The log as it is exported: everything collected plus the derived figures. */
export function exportLog(log: RunLog) {
  const data: Partial<RunLog> = { ...log };
  delete data._section;
  return { ...(data as Omit<RunLog, '_section'>), summary: summarize(log) };
}

/** The last runs' logs on this device (playtest only, plan 09 §13). */
export const HISTORY_KEY = 'cumulo.playtestStats';
const HISTORY_MAX = 20;

export function saveLog(log: RunLog): void {
  try {
    const list = loadLogs();
    list.push(exportLog(log));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(-HISTORY_MAX)));
  } catch {
    // storage full or blocked: the run's own export still works
  }
}

export function loadLogs(): ReturnType<typeof exportLog>[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function clearLogs(): void {
  localStorage.removeItem(HISTORY_KEY);
}
