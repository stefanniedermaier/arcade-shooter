import { CAMPAIGNS, type CampaignId } from './campaigns';
import { SECTION_TUNING, type Difficulty, type SectionTuning } from './difficulty';
import { ENEMY_DEFS, HARD_FOES, type EnemyKind } from './enemies';
import { FIELD_W } from './field';
import { MID_KINDS, type MidKind } from './midboss';
import type { ModId } from './modes';
import { buildSection, isSmall, withCrowd, withExtras, type Spawn } from './waves';

/**
 * The Randomizer (plan 28, owner 2027-01-02): ten waves on "Extrem" with enemies of all seven campaigns mixed, one more
 * modifier with every wave, a mid-boss by chance and a random boss. It is entered with tokens earned by campaign wins.
 *
 * Everything a run draws follows from one number, its `seed` (`randomPlan`): the checkpoint keeps only that, so a reload
 * never draws anew.
 */
export const RANDOM_WAVES = 10;

// ---- Tokens

/** Tokens a campaign win pays, every time (owner). */
export const TOKENS: Record<Difficulty, number> = { easy: 0, normal: 1, hard: 3, extreme: 5 };
/** What entering costs; the boss's fall pays it back. */
export const ENTRY = 3;
/** The most tokens wins from before 0.16.0 are worth, paid once. */
export const CREDIT_MAX = 15;
export const TOKENS_MAX = 999;

// ---- Modifiers

/** The Randomizer's own modifiers; the others are the run modes' weather (`ModId`). */
export type GlitchId = 'fast' | 'armour' | 'reload' | 'bigShots' | 'fastShots' | 'twins' | 'last' | 'lag' | 'small' | 'big' | 'crowd';
export type RandomMod = GlitchId | ModId;
/** Against the player, with two sides, a help. */
export type ModSide = 'bad' | 'mixed' | 'good';
export const RANDOM_MODS: Record<RandomMod, ModSide> = {
  fast: 'bad', armour: 'bad', reload: 'bad', bigShots: 'bad', fastShots: 'bad', twins: 'bad', last: 'bad', lag: 'bad', fog: 'bad', smog: 'bad',
  small: 'mixed', big: 'mixed', crowd: 'mixed', heat: 'mixed', thunder: 'mixed', foehn: 'mixed', acid: 'mixed',
  gold: 'good', cold: 'good',
};
export const RANDOM_MOD_IDS = Object.keys(RANDOM_MODS) as RandomMod[];
const GLITCHES: RandomMod[] = ['fast', 'armour', 'reload', 'bigShots', 'fastShots', 'twins', 'last', 'lag', 'small', 'big', 'crowd'];
export const isGlitch = (m: RandomMod): m is GlitchId => GLITCHES.includes(m);
/** The most of each side in a run: with ten draws that makes 5 or 6 bad ones, 3 or 4 with two sides and at most one help. */
const SIDE_MAX: Record<ModSide, number> = { bad: 6, mixed: 4, good: 1 };
/** Never together in one run. */
export const MOD_RIVALS: [RandomMod, RandomMod][] = [['small', 'big'], ['fog', 'smog']];

/** What the modifiers do (plan 28; measured with a dodging bot, the concept's stronger values doubled the hits). */
export const GLITCH = {
  /** Übertaktet: this much more speed. */
  fast: 0.25,
  /** Panzerung: hit points, bosses included. */
  armour: 1.15,
  /** Schnelllader: time between volleys. */
  reload: 0.85,
  bigShots: 1.35,
  fastShots: 1.2,
  small: { size: 0.7, hp: 0.8 },
  big: { size: 1.35, hp: 1.25 },
  /** Letzter Gruß: speed of the last shot. */
  last: 85,
  /** Ruckler: seconds between two jumps, seconds they are announced, width. */
  lag: { every: 3, tele: 0.6, jump: 32 },
  /** Kleinvieh: small ones that take the place of one bigger enemy (of an elite). */
  crowd: { per: 3, elite: 6 },
};
/** Every mixed enemy has 80 % of its hit points and fires with 1.8 times the pause: unbraked the mode was up to 2.2 times as hard as "Extrem". */
export const MIX_HP = 0.8;
export const MIX_FIRE = 1.8;

// ---- The mid-boss

/** The chance for a mid-boss at the end of a wave: none in wave 1, then 10 points more per wave since the start or the last one. */
export const MID_CHANCE = 0.1;
export const midChance = (since: number): number => Math.min(1, Math.max(0, since) * MID_CHANCE);

// ---- The mix

export type Role = 'swarm' | 'puff' | 'shooter' | 'odd' | 'ground' | 'cable' | 'elite' | 'hard' | 'friend';
/** Who may stand in for whom: a wave keeps its rhythm, every enemy is swapped for a drawn one of the same role. */
export const ROLES: Record<Role, EnemyKind[]> = {
  swarm: ['sootFlake', 'barkBeetle', 'blackSnow', 'microplastic', 'showDrone', 'chaffSwirl'],
  puff: ['smogPuff', 'plasticBag', 'snowball', 'oilSlick', 'dustPlume', 'skyLantern'],
  shooter: ['exhaustDrone', 'emberSprite', 'cup', 'jellyBag', 'briquette', 'adDrone', 'sprayCan'],
  odd: ['plasticBottle', 'matchstick', 'glassShard', 'toxicDrum', 'flashCamera', 'snowballBig', 'fertiliserSack', 'blastCharge', 'stubbleFire'],
  ground: ['smokestack', 'grill', 'cannon', 'oilRig', 'dumpTruck', 'skyBeamer', 'fieldSprayer'],
  cable: ['gondola', 'cabin', 'cropDuster'],
  elite: ['oilDrop', 'emberCone', 'yeti', 'plasticIslet', 'smoulderingSeam', 'mirrorBall', 'pivotArm'],
  hard: Object.values(HARD_FOES).flat(),
  friend: ['bud', 'bellflower', 'dandelion', 'sunflower', 'fish', 'gull', 'turtle', 'dolphin'],
};
/** How many kinds of a role a wave draws: about a dozen in all. */
const DRAWN: Record<Role, number> = { swarm: 2, puff: 2, shooter: 2, odd: 2, ground: 2, cable: 1, elite: 1, hard: 2, friend: 2 };
const ROLE_OF = new Map<EnemyKind, Role>((Object.entries(ROLES) as [Role, EnemyKind[]][]).flatMap(([r, kinds]) => kinds.map((k): [EnemyKind, Role] => [k, r])));
// the mine flings its lumps in swarms; it is never drawn itself, its flight needs the pit's scripts
ROLE_OF.set('coalLump', 'swarm');

/** Where an enemy comes from: its hit points and fire are tuned for its own campaign's waves. */
let homes: Map<EnemyKind, CampaignId> | null = null;
export function homeOf(kind: EnemyKind): CampaignId | undefined {
  if (!homes) {
    homes = new Map();
    for (const c of CAMPAIGNS) for (let n = 1; n <= SECTION_TUNING[c].length; n++) for (const s of buildSection(n, c, true, false, true)) if (!homes.has(s.kind)) homes.set(s.kind, c);
  }
  return homes.get(kind);
}
const PLAIN: SectionTuning = { hp: 1, fire: 1 };
/** An enemy's own tuning in a mixed wave that plays section `n`. */
export function homeTuning(kind: EnemyKind, n: number): SectionTuning {
  const c = homeOf(kind);
  return (c && SECTION_TUNING[c][n - 1]) ?? PLAIN;
}

type Random = () => number;
/** The generator of a seed (Park–Miller), the same on every device. */
export function seeded(seed: number): Random {
  let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // neighbouring seeds start close together
  next();
  next();
  return next;
}
const pick = <T>(list: readonly T[], rnd: Random): T => list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
/** `n` different ones. */
function draw<T>(list: readonly T[], n: number, rnd: Random): T[] {
  const left = [...list];
  return Array.from({ length: Math.min(n, left.length) }, () => left.splice(Math.min(left.length - 1, Math.floor(rnd() * left.length)), 1)[0]);
}

/** The ten modifiers of a run, in the order they come. */
export function drawMods(rnd: Random): RandomMod[] {
  const out: RandomMod[] = [];
  const left = [...RANDOM_MOD_IDS];
  const count: Record<ModSide, number> = { bad: 0, mixed: 0, good: 0 };
  while (out.length < RANDOM_WAVES && left.length > 0) {
    const m = draw(left, 1, rnd)[0];
    left.splice(left.indexOf(m), 1);
    if (count[RANDOM_MODS[m]] >= SIDE_MAX[RANDOM_MODS[m]]) continue;
    if (MOD_RIVALS.some(([a, b]) => (m === a && out.includes(b)) || (m === b && out.includes(a)))) continue;
    count[RANDOM_MODS[m]]++;
    out.push(m);
  }
  return out;
}

export type Cast = Record<Role, EnemyKind[]>;
/** The kinds of a wave; from at least four campaigns, flowers and animals not counted. */
export function drawCast(rnd: Random): Cast {
  for (;;) {
    const cast = Object.fromEntries((Object.keys(ROLES) as Role[]).map((r) => [r, draw(ROLES[r], DRAWN[r], rnd)])) as Cast;
    const from = new Set((Object.entries(cast) as [Role, EnemyKind[]][]).flatMap(([r, kinds]) => (r === 'friend' ? [] : kinds.map(homeOf))));
    if (from.size >= 4) return cast;
  }
}

/** Heights of the anchored hard-only enemies, and of a cable whose script gives none. */
const ANCHOR_Y: Partial<Record<EnemyKind, number>> = { seaMine: 330, minecart: 440 };
const CABLE_Y = 300;

/** A campaign's "Extrem" wave with every enemy swapped for one of the cast. */
export function mixWave(n: number, skeleton: CampaignId, cast: Cast): Spawn[] {
  const turn: Partial<Record<Role, number>> = {};
  const out: Spawn[] = [];
  for (const s of buildSection(n, skeleton, true, false, true)) {
    const role = ROLE_OF.get(s.kind);
    // belts and what else belongs to one place only stays away
    if (!role) continue;
    const at = (turn[role] = (turn[role] ?? -1) + 1);
    const kind = cast[role][at % cast[role].length];
    const spawn: Spawn = { t: s.t, kind, x: role === 'cable' ? (s.x < FIELD_W / 2 ? 0 : FIELD_W) : s.x };
    const y = role === 'cable' ? (s.y ?? CABLE_Y) : ENEMY_DEFS[kind].fuse ? (s.y ?? CABLE_Y) : ANCHOR_Y[kind];
    if (y !== undefined) spawn.y = y;
    if (s.extra) spawn.extra = true;
    if (s.crowd) spawn.crowd = true;
    out.push(spawn);
  }
  return out;
}

const byTime = (list: Spawn[]) => list.sort((a, b) => a.t - b.t);
/** Kleinvieh's own wave: whatever fires or is big gives way to a handful of small ones that do neither. */
function onlySmall(script: Spawn[], cast: Cast): Spawn[] {
  const small = [...cast.swarm, ...cast.puff];
  let i = 0;
  return byTime(script.flatMap((s): Spawn[] => {
    const role = ROLE_OF.get(s.kind)!;
    if (role === 'friend' || small.includes(s.kind)) return [s];
    const n = role === 'elite' ? GLITCH.crowd.elite : GLITCH.crowd.per;
    const mid = Math.min(FIELD_W - 70, Math.max(70, s.x));
    return Array.from({ length: n }, (_, k) => ({ t: s.t + k * 0.25, kind: small[i++ % small.length], x: mid + (k - (n - 1) / 2) * 26, ...(k > 0 ? { crowd: true } : {}) }));
  }));
}
/** Doppelbild: every other one of the extra enemies "Schwer" would add on top. */
function twins(script: Spawn[]): Spawn[] {
  const more = withExtras(script).filter((s) => !script.includes(s));
  return byTime([...script, ...more.filter((_, i) => i % 2 === 1)]);
}
/** Kleinvieh: half as many small ones on top. */
function crowd(script: Spawn[]): Spawn[] {
  return byTime([...withCrowd(script.filter((s) => !s.crowd), 1), ...script.filter((s) => s.crowd)]);
}

// ---- The plan of a run

export interface RandomWave {
  /** The world the wave is set in, and those that show through its rifts. */
  home: CampaignId;
  rifts: CampaignId[];
  /** The section of "Extrem" whose script it plays. */
  section: number;
  cast: Cast;
  /** The modifier it brings; all that hold in it. */
  mod: RandomMod;
  mods: RandomMod[];
  /** The mid-boss at its end. */
  mid?: MidKind;
}
export interface RandomPlan { waves: RandomWave[]; boss: CampaignId; rifts: CampaignId[]; mods: RandomMod[] }

/** How many rifts a wave has: 1 in the first two, 3 from wave 7 on. */
export const riftCount = (wave: number) => (wave < 3 ? 1 : wave < 7 ? 2 : 3);

function buildPlan(seed: number): RandomPlan {
  const rnd = seeded(seed);
  const mods = drawMods(rnd);
  const mids = new Set<MidKind>();
  const waves: RandomWave[] = [];
  let since = 0;
  for (let i = 0; i < RANDOM_WAVES; i++) {
    const home = pick(CAMPAIGNS.filter((c) => c !== waves[i - 1]?.home), rnd);
    const wave: RandomWave = {
      home, rifts: draw(CAMPAIGNS.filter((c) => c !== home), riftCount(i + 1), rnd), section: Math.ceil((i + 1) / 2), cast: drawCast(rnd), mod: mods[i], mods: mods.slice(0, i + 1),
    };
    // drawn whether it comes or not, so the later draws do not depend on it
    const comes = rnd() < midChance(since);
    const mid = pick(MID_KINDS.filter((k) => !mids.has(k)), rnd);
    since++;
    if (comes) {
      wave.mid = mid;
      mids.add(mid);
      // the wave after a beaten one starts from nothing again
      since = 0;
    }
    waves.push(wave);
  }
  const boss = pick(CAMPAIGNS, rnd);
  return { waves, boss, rifts: [waves[RANDOM_WAVES - 1].home === boss ? waves[RANDOM_WAVES - 1].rifts[0] : waves[RANDOM_WAVES - 1].home], mods };
}
const plans = new Map<number, RandomPlan>();
/** What the run with this seed draws; the last few are kept. */
export function randomPlan(seed: number): RandomPlan {
  let p = plans.get(seed);
  if (!p) {
    p = buildPlan(seed);
    if (plans.size > 8) plans.clear();
    plans.set(seed, p);
  }
  return p;
}
export const SEED_MAX = 2147483645;
export const newSeed = (random: Random = Math.random) => 1 + Math.floor(random() * (SEED_MAX - 1));

/** The script of wave `at` (from 0), modifiers included. */
export function randomScript(seed: number, at: number): Spawn[] {
  const wave = randomPlan(seed).waves[at];
  let script = mixWave(wave.section, wave.home, wave.cast);
  if (wave.mod === 'crowd') script = onlySmall(script, wave.cast);
  if (wave.mods.includes('crowd')) script = crowd(script);
  if (wave.mods.includes('twins')) script = twins(script);
  return script;
}

/** The small enemies that come with a mid-boss or boss of "Extrem": the cast's own, as far as they never fire. */
export const companionsOf = (wave: RandomWave): EnemyKind[] => [...wave.cast.swarm, ...wave.cast.puff].filter(isSmall);

/** What an enemy leaves, throws, spits or turns into: it may appear without being drawn. */
function follows(kind: EnemyKind): EnemyKind[] {
  const d = ENEMY_DEFS[kind];
  return [d.spawns, d.sprouts ? d.sproutKind ?? 'bud' : undefined, d.splits?.kind, d.throws?.kind, d.lobs?.kind, d.fuseLumps ? 'coalLump' : undefined, kind === 'fireworks' ? 'rocket' : undefined].filter((k): k is EnemyKind => !!k);
}
/** Every kind a wave can show, its mid-boss's own parts aside. */
export function kindsOf(wave: RandomWave): EnemyKind[] {
  const out = new Set<EnemyKind>();
  const add = (k: EnemyKind) => {
    if (out.has(k)) return;
    out.add(k);
    follows(k).forEach(add);
  };
  Object.values(wave.cast).flat().forEach(add);
  return [...out];
}
