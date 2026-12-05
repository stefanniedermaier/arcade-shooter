import type { CardId } from './cards';
import type { AvatarId } from './save';

/** The campaigns that are playable so far (plan 01 §2). All of them are open from the start. */
export type CampaignId = 'city' | 'forest';
export const CAMPAIGNS: CampaignId[] = ['city', 'forest'];

export interface CampaignDef {
  /** Avatars that may play it. */
  avatars: AvatarId[];
  /** Cards that are never offered here. */
  excluded: CardId[];
  /** The avatar its boss unlocks. */
  unlocks: AvatarId;
}

/** Forest: rain cloud only, and no lightning cards – a bolt would start a forest fire (plan 04 §1, §7). */
export const NO_LIGHTNING: CardId[] = ['heatLightning', 'charged'];

export const CAMPAIGN_DEFS: Record<CampaignId, CampaignDef> = {
  city: { avatars: ['rainCloud', 'thundercell', 'rainbowCloud'], excluded: [], unlocks: 'thundercell' },
  forest: { avatars: ['rainCloud'], excluded: NO_LIGHTNING, unlocks: 'rainbowCloud' },
};

/** The avatar that actually plays `campaign`: the chosen one if it is allowed there, else the rain cloud. */
export const playableAvatar = (campaign: CampaignId, avatar: AvatarId): AvatarId => (CAMPAIGN_DEFS[campaign].avatars.includes(avatar) ? avatar : 'rainCloud');
