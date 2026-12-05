import { CAMPAIGNS, type CampaignId } from './campaigns';

/** Avatars unlocked so far; stored on the device only (plan 01 §8). The rain cloud is always there. */
export type AvatarId = 'rainCloud' | 'thundercell' | 'rainbowCloud' | 'hailCloud' | 'swirlCloud' | 'gustCloud' | 'auroraCloud';

/** The avatars a campaign boss can unlock. */
const UNLOCKABLE: AvatarId[] = ['thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];

const KEY = 'cumulo.unlocked';

export function loadUnlocked(): AvatarId[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    const list = Array.isArray(raw) ? raw.filter((v): v is AvatarId => UNLOCKABLE.includes(v)) : [];
    return ['rainCloud', ...UNLOCKABLE.filter((a) => list.includes(a))];
  } catch {
    return ['rainCloud'];
  }
}

/** Remember an unlocked avatar; returns true if it is new. Storage errors are ignored. */
export function unlock(id: AvatarId): boolean {
  if (loadUnlocked().includes(id)) return false;
  try {
    const stored: string[] = loadUnlocked().filter((a) => a !== 'rainCloud');
    localStorage.setItem(KEY, JSON.stringify([...stored, id]));
  } catch {
    /* private mode or full storage: the unlock simply is not remembered */
  }
  return true;
}

const SELECTED = 'cumulo.avatar';

/** The avatar chosen last, if it is still unlocked. */
export function loadSelected(): AvatarId {
  try {
    const id = localStorage.getItem(SELECTED) as AvatarId | null;
    return id && UNLOCKABLE.includes(id) && loadUnlocked().includes(id) ? id : 'rainCloud';
  } catch {
    return 'rainCloud';
  }
}

export function saveSelected(id: AvatarId): void {
  try {
    localStorage.setItem(SELECTED, id);
  } catch {
    /* not remembered */
  }
}

const CAMPAIGN = 'cumulo.campaign';

/** The campaign chosen last (city by default). */
export function loadCampaign(): CampaignId {
  try {
    const id = localStorage.getItem(CAMPAIGN) as CampaignId | null;
    return id && CAMPAIGNS.includes(id) ? id : 'city';
  } catch {
    return 'city';
  }
}

export function saveCampaign(id: CampaignId): void {
  try {
    localStorage.setItem(CAMPAIGN, id);
  } catch {
    /* not remembered */
  }
}

const BEST = 'cumulo.best.';

/** The best score of a campaign on this device (plan 04 §9, open item 1: best run per campaign). */
export function loadBest(campaign: CampaignId): number {
  try {
    const n = Number(localStorage.getItem(BEST + campaign));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** Remember a score if it beats the best one; returns true if it does. */
export function saveBest(campaign: CampaignId, score: number): boolean {
  if (!(score > loadBest(campaign))) return false;
  try {
    localStorage.setItem(BEST + campaign, String(Math.floor(score)));
  } catch {
    /* not remembered */
  }
  return true;
}
