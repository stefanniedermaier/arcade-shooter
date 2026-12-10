import { beforeEach, describe, expect, it } from 'vitest';
import { SAVE_KEY, clearedBy, clearedWith, MAX_IMPORT, applyImport, deleteAll, emptySave, exportSave, hasBackup, highscores, load, loadBest, loadCampaign, loadInput, loadLocale, loadUnlocked, migrate, parseImport, recordRun, saveCampaign, saveInput, saveLocale, undoImport, unlock, validate } from './save';
const docs = import.meta.glob('../../docs/privacy.md', { query: '?raw', import: 'default', eager: true });
const sources = import.meta.glob(['./save.ts', './settings.ts', '../pwa.ts'], { query: '?raw', import: 'default', eager: true });
import de from '../i18n/de';
import en from '../i18n/en';

beforeEach(() => localStorage.clear());

describe('the versioned save (plan 09 §3)', () => {
  it('migrates the loose keys of the old versions once and removes them', () => {
    localStorage.setItem('cumulo.unlocked', JSON.stringify(['thundercell', 'bogus']));
    localStorage.setItem('cumulo.avatar', 'thundercell');
    localStorage.setItem('cumulo.campaign', 'forest');
    localStorage.setItem('cumulo.input', 'joystick');
    localStorage.setItem('cumulo.best.city', '1234');
    expect(loadUnlocked()).toEqual(['rainCloud', 'thundercell']);
    expect(loadCampaign()).toBe('forest');
    expect(loadInput()).toBe('joystick');
    expect(loadBest('city')).toBe(1234);
    expect(localStorage.getItem('cumulo.unlocked')).toBeNull();
    expect(localStorage.getItem('cumulo.best.city')).toBeNull();
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it('falls back to defaults on a broken save and remembers locale and settings', () => {
    localStorage.setItem(SAVE_KEY, '{nope');
    expect(load()).toEqual(emptySave());
    expect(loadLocale()).toBeNull();
    saveLocale('de');
    saveInput('joystick');
    saveCampaign('night');
    expect([loadLocale(), loadInput(), loadCampaign()]).toEqual(['de', 'joystick', 'night']);
  });

  it('whitelists everything on load', () => {
    const d = validate({ app: 'cumulo', unlocked: { thundercell: '2026-12-04', evil: 'x' }, selected: { avatar: 'rainbowCloud', campaign: 'nope' }, settings: { input: 'x', locale: 'fr', a11y: { reduceMotion: true, other: true } }, highscores: { city: { rainCloud: Array.from({ length: 15 }, (_, i) => ({ points: i + 1, reached: 'boss', kills: -4, cards: ['a', 3] })) } }, totals: { runs: -1, points: 1e99 }, extra: 1 });
    expect(Object.keys(d.unlocked)).toEqual(['thundercell']);
    expect(d.selected).toEqual({ avatar: 'rainCloud', campaign: 'city' });
    expect(d.settings.input).toBe('touchpad');
    expect(d.settings.locale).toBeNull();
    expect(d.settings.a11y.reduceMotion).toBe(true);
    expect(highscoresOf(d)).toHaveLength(10);
    expect(highscoresOf(d)[0].points).toBe(15);
    expect(highscoresOf(d)[0].cards).toEqual(['a']);
    expect(d.totals.runs).toBe(0);
    expect(d).not.toHaveProperty('extra');
  });

  it('refuses a newer version', () => {
    expect(migrate({ app: 'cumulo', version: 99 })).toBeNull();
  });
});

const highscoresOf = (d: ReturnType<typeof validate>) => d.highscores.city?.rainCloud ?? [];

describe('high scores and totals (plan 09 §2.2)', () => {
  it('keeps the top 10 per campaign and cloud, returns the rank and counts totals', () => {
    for (let i = 1; i <= 12; i++) recordRun('city', 'rainCloud', { points: i * 100, reached: 2, kills: 5, cards: [] }, false);
    expect(highscores('city', 'rainCloud')).toHaveLength(10);
    expect(highscores('city', 'rainCloud')[0].points).toBe(1200);
    expect(recordRun('city', 'rainCloud', { points: 5000, reached: 'boss', kills: 9, cards: ['x'] }, true)).toBe(1);
    expect(recordRun('city', 'rainCloud', { points: 1, reached: 1, kills: 0, cards: [] }, false)).toBe(0);
    expect(load().totals.runs).toBe(14);
    expect(load().totals.bossesDefeated).toBe(1);
    expect(highscores('city', 'thundercell')).toEqual([]);
    expect(loadBest('city')).toBe(5000);
  });
});

describe('levels beaten per cloud', () => {
  it('records a win once with its first date and lists it both ways', () => {
    recordRun('city', 'hailCloud', { points: 10, reached: 3, kills: 1, cards: [] }, false);
    expect(clearedWith('city')).toEqual([]);
    recordRun('city', 'hailCloud', { points: 900, reached: 'boss', kills: 9, cards: [] }, true);
    const first = load().cleared.city?.hailCloud;
    recordRun('city', 'hailCloud', { points: 950, reached: 'boss', kills: 9, cards: [] }, true);
    expect(load().cleared.city?.hailCloud).toBe(first);
    expect(clearedWith('city')).toEqual(['hailCloud']);
    expect(clearedBy('hailCloud')).toEqual(['city']);
    expect(clearedBy('rainCloud')).toEqual([]);
  });

  it('fills the record from older saves with a won run in the high scores', () => {
    const d = validate({ ...emptySave(), cleared: undefined, highscores: { forest: { gustCloud: [{ points: 5, reached: 'boss', kills: 1, cards: [], date: '2026-11-02' }] } } });
    expect(d.cleared.forest?.gustCloud).toBe('2026-11-02');
  });
});

describe('export, import, delete (plan 09 §3.2 – §3.5)', () => {
  it('round-trips through export and import, replacing everything and offering an undo', () => {
    unlock('hailCloud');
    recordRun('forest', 'rainCloud', { points: 777, reached: 3, kills: 1, cards: [] }, false);
    const file = exportSave('1.2.3');
    expect(JSON.parse(file).appVersion).toBe('1.2.3');
    const r = parseImport(file);
    expect(r.ok).toBe(true);
    // a different state on this device
    localStorage.clear();
    unlock('gustCloud');
    if (!r.ok) throw new Error('unexpected');
    expect(r.summary.best).toEqual({ campaign: 'forest', points: 777 });
    applyImport(r.data);
    expect(loadUnlocked()).toEqual(['rainCloud', 'hailCloud']);
    expect(hasBackup()).toBe(true);
    expect(undoImport()).toBe(true);
    expect(loadUnlocked()).toEqual(['rainCloud', 'gustCloud']);
    expect(hasBackup()).toBe(false);
  });

  it('rejects foreign, too large, broken and newer files', () => {
    expect(parseImport('x'.repeat(MAX_IMPORT + 1))).toEqual({ ok: false, reason: 'tooLarge' });
    expect(parseImport('{nope')).toEqual({ ok: false, reason: 'notJson' });
    expect(parseImport('{"app":"other"}')).toEqual({ ok: false, reason: 'notCumulo' });
    expect(parseImport('[]')).toEqual({ ok: false, reason: 'notCumulo' });
    expect(parseImport('{"app":"cumulo","version":99}')).toEqual({ ok: false, reason: 'tooNew' });
  });

  it('deletes every cumulo key', () => {
    unlock('hailCloud');
    localStorage.setItem('cumulo.save.backup', '{}');
    localStorage.setItem('other', '1');
    deleteAll();
    expect(Object.keys(localStorage)).toEqual(['other']);
  });
});

describe('texts of the app shell', () => {
  it('has German and English texts for the menu, data and legal pages', () => {
    for (const t of [en, de]) {
      for (const k of ['play', 'about', 'imprint', 'privacy', 'startRun', 'rankLine']) expect(t[k as keyof typeof t]).toBeTruthy();
      expect(Object.keys(t.legalPage).length).toBeGreaterThan(15);
      expect(Object.keys(t.data.reasons)).toEqual(['tooLarge', 'notJson', 'notCumulo', 'tooNew']);
    }
    expect(en.subtitle).toBe('Clear Skies');
  });
});

describe('privacy document (plan 09 §6)', () => {
  it('mentions every cumulo.* key the code uses', () => {
    const doc = Object.values(docs).join('\n');
    const keys = new Set<string>();
    for (const src of Object.values(sources) as string[]) for (const m of src.matchAll(/'(cumulo\.[a-zA-Z.]+)'/g)) keys.add(m[1]);
    expect(keys.size).toBeGreaterThan(3);
    for (const k of keys) expect(doc, k).toContain('`' + k);
  });
});
