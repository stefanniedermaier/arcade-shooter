/** Avatars unlocked so far; stored on the device only (plan 01 §8). The rain cloud is always there. */
export type AvatarId = 'rainCloud' | 'thundercell';

const KEY = 'cumulo.unlocked';

export function loadUnlocked(): AvatarId[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    const list = Array.isArray(raw) ? raw.filter((v): v is AvatarId => v === 'thundercell') : [];
    return ['rainCloud', ...list];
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
    const id = localStorage.getItem(SELECTED);
    return id === 'thundercell' && loadUnlocked().includes(id) ? id : 'rainCloud';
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
