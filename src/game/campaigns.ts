import type { CardId } from './cards';
import type { AvatarId } from './save';

/** The campaigns that are playable so far (plan 01 §2). All of them are open from the start. */
export type CampaignId = 'city' | 'forest' | 'mountains' | 'ocean' | 'mine' | 'night' | 'prairie';
export const CAMPAIGNS: CampaignId[] = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'];

export interface CampaignDef {
  /** Avatars that may play it. */
  avatars: AvatarId[];
  /** Cards that are never offered here. */
  excluded: CardId[];
  /** The avatar its boss unlocks. */
  unlocks: AvatarId;
}

/** Forest and ocean: no lightning cards – a bolt would start a forest fire or hurt the animals (plan 04 §1, §7, plan 06 §7). */
export const NO_LIGHTNING: CardId[] = ['heatLightning', 'charged'];

/** Every cloud may play every campaign (owner, 2026-12-09); before, the forest and the ocean had no thundercell, the night no rainbow cloud. */
const EVERY_CLOUD: AvatarId[] = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud'];

/** Ocean (plan 06 §7): no lightning over a sea full of animals; the cards are the same as the forest's. */
export const CAMPAIGN_DEFS: Record<CampaignId, CampaignDef> = {
  city: { avatars: EVERY_CLOUD, excluded: [], unlocks: 'thundercell' },
  // Forest (plan 04): no lightning cards in a dry forest; the Clear-Cutter unlocks the rainbow cloud
  forest: { avatars: EVERY_CLOUD, excluded: NO_LIGHTNING, unlocks: 'rainbowCloud' },
  // Mountains (plan 05 §4): no card is removed; the Smoke Dragon unlocks the hail cloud
  mountains: { avatars: EVERY_CLOUD, excluded: [], unlocks: 'hailCloud' },
  ocean: { avatars: EVERY_CLOUD, excluded: NO_LIGHTNING, unlocks: 'swirlCloud' },
  // Starry night (plan 08 §4): Sonne im Rücken is not offered without the sun
  night: { avatars: EVERY_CLOUD, excluded: ['sunBehind'], unlocks: 'auroraCloud' },
  // Open-pit mine (plan 07 §4): no card is removed; the wind is the restriction
  mine: { avatars: EVERY_CLOUD, excluded: [], unlocks: 'gustCloud' },
  // Prairie (plan 11 §4): no card is removed; the dust fronts are the restriction; the Giant Combine unlocks the tornado cloud
  prairie: { avatars: EVERY_CLOUD, excluded: [], unlocks: 'tornadoCloud' },
};

/** The avatar that actually plays `campaign`: the chosen one if it is allowed there, else the rain cloud (all are allowed everywhere now). */
export const playableAvatar = (campaign: CampaignId, avatar: AvatarId): AvatarId => (CAMPAIGN_DEFS[campaign].avatars.includes(avatar) ? avatar : 'rainCloud');
