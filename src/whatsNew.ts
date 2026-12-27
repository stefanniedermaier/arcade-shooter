import { shallowRef } from 'vue';
import { isFreshDevice, loadSeenVersion, saveSeenVersion } from './game/save';
import type { ReleaseNote } from './releaseNotes';

/**
 * *What's new* after an update, as in Riddles: the app remembers the version the player last saw. When a newer version
 * starts, the dialog (WhatsNewDialog.vue) lists the release notes of every version since then.
 * - A fresh install shows nothing (there is nothing "new" yet).
 * - Players from before this feature have no stored version; they see the notes of the current version only.
 * - The version counts as seen once the dialog is closed, so an app closed right after the update shows them again.
 */

/** Release notes waiting to be shown (newest first); empty while there is nothing to show. */
export const pendingNotes = shallowRef<readonly ReleaseNote[]>([]);

/** Compares two `MAJOR.MINOR.PATCH` versions (a pre-release suffix is ignored). */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => v.split('-')[0].split('.').map((p) => Number(p) || 0);
  const [pa, pb] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** The notes of every version after `from` up to and including `to`, newest first, without empty ones; `from = null`: only `to`. */
export function notesBetween(notes: readonly ReleaseNote[], from: string | null, to: string): ReleaseNote[] {
  return notes
    .filter((n) => (from === null ? compareVersions(n.version, to) === 0 : compareVersions(n.version, from) > 0 && compareVersions(n.version, to) <= 0))
    .filter((n) => n.en.length > 0 || n.de.length > 0)
    .sort((a, b) => compareVersions(b.version, a.version));
}

/** Decides at start-up whether to show the dialog; call it before anything writes to the storage (main.ts). */
export async function initWhatsNew(current: string = __APP_VERSION__): Promise<void> {
  const seen = loadSeenVersion();
  if (seen === null && isFreshDevice()) {
    saveSeenVersion(current);
    return;
  }
  if (seen !== null && compareVersions(current, seen) <= 0) {
    // the same version, or an older one (a rollback): nothing new, but remember what runs
    if (seen !== current) saveSeenVersion(current);
    return;
  }
  // loaded only when needed: the notes are not part of the start bundle
  const { releaseNotes } = await import('./releaseNotes');
  const notes = notesBetween(releaseNotes, seen, current);
  if (notes.length === 0) saveSeenVersion(current);
  else pendingNotes.value = notes;
}

/** Closes the dialog; the running version counts as seen. */
export function dismissWhatsNew(current: string = __APP_VERSION__): void {
  pendingNotes.value = [];
  saveSeenVersion(current);
}

/** Opens the dialog with the notes of every version (About and Settings → What's new). */
export async function showAllNotes(): Promise<void> {
  const { releaseNotes } = await import('./releaseNotes');
  pendingNotes.value = notesBetween(releaseNotes, '0.0.0', __APP_VERSION__);
}
