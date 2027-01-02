import type { AvatarId } from './save';
import type { CampaignId } from './campaigns';
import { HARD_FOES, type EnemyKind } from './enemies';
import { MID_OF, midsOf, type MidKind } from './midboss';
import type { ModId } from './modes';
import { buildSection, SECTION_COUNT } from './waves';

/**
 * A tip on the loading screen: an enemy of the level the run starts in, its boss or mid-boss, something special about
 * the level (a campaign mechanic, a weather modifier of the run) or a general hint (owner, 2026-12-20: the tips only knew
 * the enemies of the sections and the bosses).
 */
export type Tip =
  | { kind: 'enemy'; id: EnemyKind }
  | { kind: 'boss'; campaign: CampaignId }
  | { kind: 'mid'; id: MidKind }
  | { kind: 'feature'; id: FeatureId }
  | { kind: 'mod'; id: ModId };

/** Kinds with no tip of their own: the belt's lumps come with the conveyor, the pellets with the fertiliser sack, the rockets with the fireworks. */
const NO_TIP: EnemyKind[] = ['beltLump', 'pellet', 'rocket'];
/** Kinds only the bosses send (their tips show on the boss's loading screen). */
const BOSS_MINIONS: Partial<Record<CampaignId, EnemyKind[]>> = { city: ['pipeDrone'], prairie: ['bale'] };
/** Lamps that moths circle (as sim.ts's `MOTH_HOSTS`): a section with one of them has moths too. */
const MOTH_HOSTS: EnemyKind[] = ['adDrone', 'skyLantern', 'skyBeamer'];

/**
 * Something special about a level, with the campaign it belongs to (none: every campaign) and the first section it
 * shows in; `with`: only in a section that sends this enemy; `avatar`: only for this cloud.
 */
export const FEATURES = {
  meadow: { campaign: 'forest', from: 1 },
  iceShell: { campaign: 'mountains', from: 3 },
  animals: { campaign: 'ocean', from: 1 },
  shadow: { campaign: 'ocean', from: 1 },
  current: { campaign: 'ocean', from: 4 },
  gusts: { campaign: 'mine', from: 2 },
  constellations: { campaign: 'night', from: 1 },
  spotted: { campaign: 'night', from: 1, with: 'skyBeamer' },
  dustFronts: { campaign: 'prairie', from: 2 },
  shopLock: { from: 1 },
  synergy: { from: 1 },
  special: { from: 1 },
  mark: { from: 1, avatar: 'thundercell' },
  achievements: { from: 1 },
} as const satisfies Record<string, { campaign?: CampaignId; from: number; with?: EnemyKind; avatar?: AvatarId }>;
export type FeatureId = keyof typeof FEATURES;
export const FEATURE_IDS = Object.keys(FEATURES) as FeatureId[];

/** The kinds that spawn in a section of a campaign (sorted, each once), moths with their lamps; with `hard` the hard-only ones too (plan 15), on "Extrem" from section 1. */
export function sectionKinds(campaign: CampaignId, section: number, hard = false, extreme = false): EnemyKind[] {
  const kinds = new Set(buildSection(section, campaign, hard, false, extreme).map((s) => s.kind));
  if (MOTH_HOSTS.some((k) => kinds.has(k))) kinds.add('moth');
  return [...kinds].filter((k) => !NO_TIP.includes(k)).sort();
}

/** The features of a section of a campaign. */
export function sectionFeatures(campaign: CampaignId, section: number, kinds: EnemyKind[] = sectionKinds(campaign, section), avatar?: AvatarId): FeatureId[] {
  return FEATURE_IDS.filter((id) => {
    const f: { campaign?: CampaignId; from: number; with?: EnemyKind; avatar?: AvatarId } = FEATURES[id];
    return (!f.campaign || f.campaign === campaign) && section >= f.from && (!f.with || kinds.includes(f.with)) && (!f.avatar || f.avatar === avatar);
  });
}

/** Everything the loading screen may tell about where the run starts. */
export function tipPool(campaign: CampaignId, section: number, opts: { mid?: boolean | MidKind; mods?: ModId[]; hard?: boolean; extreme?: boolean; avatar?: AvatarId } = {}): Tip[] {
  const mods: Tip[] = (opts.mods ?? []).map((id) => ({ kind: 'mod', id }));
  if (opts.mid) return [{ kind: 'mid', id: opts.mid === true ? MID_OF[campaign] : opts.mid }, ...mods];
  if (section > SECTION_COUNT) return [{ kind: 'boss', campaign }, ...(BOSS_MINIONS[campaign] ?? []).map((id): Tip => ({ kind: 'enemy', id })), ...mods];
  const kinds = sectionKinds(campaign, section, opts.hard, opts.extreme);
  return [...kinds.map((id): Tip => ({ kind: 'enemy', id })), ...sectionFeatures(campaign, section, kinds, opts.avatar).map((id): Tip => ({ kind: 'feature', id })), ...mods];
}

/**
 * A random tip for where the run starts. A boss fight or a mid-boss names its boss half of the time, else what comes
 * with it (its minions, the run's weather); a section picks among its enemies and features alike.
 */
export function pickTip(campaign: CampaignId, section: number, rand: () => number = Math.random, opts: { mid?: boolean | MidKind; mods?: ModId[]; hard?: boolean; extreme?: boolean; avatar?: AvatarId } = {}): Tip {
  const pool = tipPool(campaign, section, opts);
  if (pool.length === 0) return { kind: 'boss', campaign };
  if ((opts.mid || section > SECTION_COUNT) && pool.length > 1) {
    const r = rand();
    if (r < 0.5) return pool[0];
    return pool[1 + (Math.floor(((r - 0.5) / 0.5) * (pool.length - 1)) % (pool.length - 1))];
  }
  return pool[Math.floor(rand() * pool.length) % pool.length];
}

/** The sprite that shows the tip's enemy (enemies with three looks show the first); bosses show their most telling part. */
export const BOSS_PICTURES: Record<CampaignId, string> = { city: 'stackTower', forest: 'cutterBody', mountains: 'dragonHead', ocean: 'maelstromSpiral', mine: 'excWheel', night: 'lightScreen', prairie: 'combBody' };
/** A sprite for each feature (the cloud's own sprite for the general hints). */
export const FEATURE_PICTURES: Record<FeatureId, string> = {
  meadow: 'budOpen0', iceShell: 'iceShell', animals: 'fishFree', shadow: 'seaRipple', current: 'seaSwell', gusts: 'vaneSock', constellations: 'conCassiopeia',
  spotted: 'skyBeamer', dustFronts: 'dustBand', shopLock: '', synergy: '', special: '', mark: '', achievements: '',
};
/** A sprite for each weather modifier where one fits. */
const MOD_PICTURES: Partial<Record<ModId, string>> = { foehn: 'vaneSock', smog: 'smogPuff', heat: 'sun', cold: 'flake', thunder: 'sparkShot' };
export function tipPicture(tip: Tip): string[] {
  switch (tip.kind) {
    case 'boss': return [BOSS_PICTURES[tip.campaign]];
    case 'mid': return [tip.id];
    case 'feature': return FEATURE_PICTURES[tip.id] ? [FEATURE_PICTURES[tip.id]] : [];
    case 'mod': return MOD_PICTURES[tip.id] ? [MOD_PICTURES[tip.id]!] : [];
    default: return [tip.id, `${tip.id}0`];
  }
}

/** What a mid-boss brings along that can be hit on its own. */
export const MID_PARTS: Partial<Record<MidKind, EnemyKind[]>> = { jamBus: ['jamCar'], beetleQueen: ['beetleEgg'], ghostNet: ['netBuoy'], wreckingBall: ['ironBall'], emberFox: ['foxStump'], sootBall: ['snowDrift'], trashKraken: ['krakenArm'], blastMaster: ['fuseSpark'], ferrisWheel: ['wheelCar'], scarecrow: ['strawCrow'],
  vice: ['viceNut'], pitchSpider: ['spiderThread', 'webKnot'], grumbleHorn: ['hornBell'], canCrab: ['crabHouse'], windingTower: ['mineCage'], neonSnake: ['snakeBody', 'snakeLamp'], seedDrill: ['seedling', 'thistle'] };

/**
 * Everything a campaign holds, for its guide page (owner, 2026-12-20): the enemies of all its sections and those its boss
 * sends, its two hard-only enemies (plan 15), its three mid-bosses with their parts, and its own features (the general hints left out).
 */
export function campaignRoster(campaign: CampaignId): { foes: EnemyKind[]; hard: EnemyKind[]; mids: { id: MidKind; parts: EnemyKind[] }[]; features: FeatureId[] } {
  const foes = new Set<EnemyKind>();
  const features = new Set<FeatureId>();
  for (let n = 1; n <= SECTION_COUNT; n++) {
    const kinds = sectionKinds(campaign, n);
    kinds.forEach((k) => foes.add(k));
    sectionFeatures(campaign, n, kinds).forEach((f) => features.add(f));
  }
  (BOSS_MINIONS[campaign] ?? []).forEach((k) => foes.add(k));
  return { foes: [...foes], hard: [...HARD_FOES[campaign]], mids: midsOf(campaign).map((id) => ({ id, parts: MID_PARTS[id] ?? [] })), features: FEATURE_IDS.filter((f) => features.has(f) && 'campaign' in FEATURES[f]) };
}
