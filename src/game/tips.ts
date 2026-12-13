import type { CampaignId } from './campaigns';
import type { EnemyKind } from './enemies';
import { buildSection, SECTION_COUNT } from './waves';

/** A tip on the loading screen: an enemy of the level the run starts in, or its boss. */
export type Tip = { kind: 'enemy'; id: EnemyKind } | { kind: 'boss'; campaign: CampaignId };

/** Kinds with no tip of their own: the stack's drones only come with the boss, the belt's lumps with the conveyor. */
const NO_TIP: EnemyKind[] = ['pipeDrone', 'beltLump', 'pellet', 'bale'];

/** The kinds that spawn in a section of a campaign (sorted, each once). */
export function sectionKinds(campaign: CampaignId, section: number): EnemyKind[] {
  return [...new Set(buildSection(section, campaign).map((s) => s.kind))].filter((k) => !NO_TIP.includes(k)).sort();
}

/** A random enemy of the section the run starts in; past the last section (the boss fight) the boss. */
export function pickTip(campaign: CampaignId, section: number, rand: () => number = Math.random): Tip {
  if (section > SECTION_COUNT) return { kind: 'boss', campaign };
  const kinds = sectionKinds(campaign, section);
  if (!kinds.length) return { kind: 'boss', campaign };
  return { kind: 'enemy', id: kinds[Math.floor(rand() * kinds.length) % kinds.length] };
}

/** The sprite that shows the tip's enemy (enemies with three looks show the first); bosses show their most telling part. */
export const BOSS_PICTURES: Record<CampaignId, string> = { city: 'stackTower', forest: 'cutterBody', mountains: 'dragonHead', ocean: 'maelstromSpiral', mine: 'excWheel', night: 'lightScreen', prairie: 'combBody' };
export const tipPicture = (tip: Tip): string[] => (tip.kind === 'boss' ? [BOSS_PICTURES[tip.campaign]] : [tip.id, `${tip.id}0`]);
