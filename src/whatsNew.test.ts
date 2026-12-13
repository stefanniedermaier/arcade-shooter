import { beforeEach, describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { releaseNotes } from './releaseNotes';
import { compareVersions, dismissWhatsNew, initWhatsNew, notesBetween, pendingNotes, showAllNotes } from './whatsNew';
import { SAVE_KEY, SEEN_KEY } from './game/save';

beforeEach(() => {
  localStorage.clear();
  pendingNotes.value = [];
});

describe('release notes', () => {
  it('have an entry for the version in package.json, newest first, in both languages', () => {
    expect(releaseNotes[0].version).toBe(pkg.version);
    for (let i = 1; i < releaseNotes.length; i++) expect(compareVersions(releaseNotes[i - 1].version, releaseNotes[i].version)).toBeGreaterThan(0);
    for (const n of releaseNotes) {
      expect(n.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(n.de.length).toBe(n.en.length);
    }
  });

  it('compares versions and picks the notes between two of them', () => {
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0-beta', '1.0.0')).toBe(0);
    expect(notesBetween(releaseNotes, '0.4.3', '0.5.0').map((n) => n.version)).toEqual(['0.5.0', '0.4.4']);
    expect(notesBetween(releaseNotes, null, '0.5.0').map((n) => n.version)).toEqual(['0.5.0']);
  });
});

describe('What\'s new after an update', () => {
  it('shows nothing on a fresh install and remembers the version', async () => {
    await initWhatsNew('0.6.0');
    expect(pendingNotes.value).toHaveLength(0);
    expect(localStorage.getItem(SEEN_KEY)).toBe('0.6.0');
  });

  it('shows the current notes to a player from before this feature', async () => {
    localStorage.setItem(SAVE_KEY, '{}');
    await initWhatsNew('0.7.0');
    expect(pendingNotes.value.map((n) => n.version)).toEqual(['0.7.0']);
    // closed: seen, not shown again
    dismissWhatsNew('0.7.0');
    expect(pendingNotes.value).toHaveLength(0);
    await initWhatsNew('0.7.0');
    expect(pendingNotes.value).toHaveLength(0);
  });

  it('shows every version since the one last seen; an app closed before the dialog shows it again', async () => {
    localStorage.setItem(SAVE_KEY, '{}');
    localStorage.setItem(SEEN_KEY, '0.5.0');
    await initWhatsNew('0.7.0');
    expect(pendingNotes.value.map((n) => n.version)).toEqual(['0.7.0', '0.6.0']);
    pendingNotes.value = [];
    await initWhatsNew('0.7.0');
    expect(pendingNotes.value).toHaveLength(2);
  });

  it('shows nothing on the same or an older version', async () => {
    localStorage.setItem(SAVE_KEY, '{}');
    localStorage.setItem(SEEN_KEY, '0.8.0');
    await initWhatsNew('0.6.0');
    expect(pendingNotes.value).toHaveLength(0);
    expect(localStorage.getItem(SEEN_KEY)).toBe('0.6.0');
  });

  it('lists every version from the About page', async () => {
    await showAllNotes();
    expect(pendingNotes.value.length).toBe(releaseNotes.length);
  });
});
