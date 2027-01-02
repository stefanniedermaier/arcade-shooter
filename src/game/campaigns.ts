import type { AvatarId } from './save';

/** The campaigns that are playable so far (plan 01 §2). All of them are open from the start. */
export type CampaignId = 'city' | 'forest' | 'mountains' | 'ocean' | 'mine' | 'night' | 'prairie';
export const CAMPAIGNS: CampaignId[] = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'];

export interface CampaignDef {
  /** Avatars that may play it. */
  avatars: AvatarId[];
  /** The avatar its boss unlocks. */
  unlocks: AvatarId;
}

/** Every cloud may play every campaign (owner, 2026-12-09); before, the forest and the ocean had no thundercell, the night no rainbow cloud. */
const EVERY_CLOUD: AvatarId[] = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud', 'tornadoCloud', 'bloodSnowCloud', 'virgaCloud', 'acidCloud', 'rustCloud', 'mammatusCloud', 'flockCloud'];

/**
 * Every card may be taken in every campaign (owner, 2026-12-20); before, the forest and the ocean offered no lightning
 * cards and the starry night no Sonne im Rücken. Each boss unlocks a cloud.
 */
export const CAMPAIGN_DEFS: Record<CampaignId, CampaignDef> = {
  city: { avatars: EVERY_CLOUD, unlocks: 'thundercell' },
  forest: { avatars: EVERY_CLOUD, unlocks: 'rainbowCloud' },
  mountains: { avatars: EVERY_CLOUD, unlocks: 'hailCloud' },
  ocean: { avatars: EVERY_CLOUD, unlocks: 'swirlCloud' },
  night: { avatars: EVERY_CLOUD, unlocks: 'auroraCloud' },
  mine: { avatars: EVERY_CLOUD, unlocks: 'gustCloud' },
  prairie: { avatars: EVERY_CLOUD, unlocks: 'tornadoCloud' },
};

/** The avatar that actually plays `campaign`: the chosen one if it is allowed there, else the rain cloud (all are allowed everywhere now). */
export const playableAvatar = (campaign: CampaignId, avatar: AvatarId): AvatarId => (CAMPAIGN_DEFS[campaign].avatars.includes(avatar) ? avatar : 'rainCloud');
