import { beforeEach, describe, expect, it } from 'vitest';
import { SAVE_KEY, clearedBy, clearedWith, MAX_IMPORT, applyImport, deleteAll, emptySave, exportSave, hasBackup, clearedLevel, extremeUnlocked, hardUnlocked, load, loadCampaign, loadDifficulty, saveDifficulty, loadInput, loadLocale, loadUnlocked, migrate, parseImport, recordRun, saveCampaign, saveInput, saveLocale, undoImport, unlock, validate } from './save';
import { CAMPAIGNS } from './campaigns';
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
    expect(load()).not.toHaveProperty('highscores');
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
    expect(d.selected).toEqual({ avatar: 'rainCloud', campaign: 'city', difficulty: 'normal' });
    expect(d.settings.input).toBe('touchpad');
    expect(d.settings.locale).toBeNull();
    expect(d.settings.a11y.reduceMotion).toBe(true);
    // the high-score lists are gone (2026-12-13); a won run in them still counts as beaten
    expect(d).not.toHaveProperty('highscores');
    expect(d.cleared.city?.rainCloud).toBe('1970-01-01');
    expect(d.totals.runs).toBe(0);
    expect(d).not.toHaveProperty('extra');
  });

  it('refuses a newer version', () => {
    expect(migrate({ app: 'cumulo', version: 99 })).toBeNull();
  });
});

describe('runs and totals (plan 09 §2.2)', () => {
  it('counts runs, points and bosses', () => {
    for (let i = 1; i <= 3; i++) recordRun('city', 'rainCloud', i * 100, false);
    recordRun('city', 'rainCloud', 5000, true);
    expect(load().totals).toEqual({ runs: 4, bossesDefeated: 1, points: 5600 });
  });
});

describe('levels beaten per cloud', () => {
  it('records a win once with its first date and lists it both ways', () => {
    recordRun('city', 'hailCloud', 10, false);
    expect(clearedWith('city')).toEqual([]);
    recordRun('city', 'hailCloud', 900, true);
    const first = load().cleared.city?.hailCloud;
    recordRun('city', 'hailCloud', 950, true);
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

describe('difficulty "Schwer" (2026-12-13)', () => {
  const CAMPS = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'] as const;

  it('opens once every campaign has been beaten with any cloud', () => {
    saveDifficulty('hard');
    for (const c of CAMPS.slice(0, -1)) recordRun(c, 'rainCloud', 100, true);
    expect(hardUnlocked()).toBe(false);
    // still locked: the choice is kept but the run is normal
    expect(load().selected.difficulty).toBe('hard');
    expect(loadDifficulty()).toBe('normal');
    recordRun('prairie', 'tornadoCloud', 100, false);
    expect(hardUnlocked()).toBe(false);
    recordRun('prairie', 'tornadoCloud', 100, true);
    expect(hardUnlocked()).toBe(true);
    expect(loadDifficulty()).toBe('hard');
    saveDifficulty('normal');
    expect(loadDifficulty()).toBe('normal');
  });

  it('records the highest difficulty beaten per campaign and cloud', () => {
    expect(clearedLevel('ocean', 'swirlCloud')).toBeNull();
    recordRun('ocean', 'swirlCloud', 100, true);
    expect(clearedLevel('ocean', 'swirlCloud')).toBe('normal');
    recordRun('ocean', 'swirlCloud', 100, true, 'hard');
    expect(clearedLevel('ocean', 'swirlCloud')).toBe('hard');
    // a later normal win does not take it back
    recordRun('ocean', 'swirlCloud', 100, true);
    expect(clearedLevel('ocean', 'swirlCloud')).toBe('hard');
    // a first win on hard counts as beaten at all, too
    recordRun('mine', 'gustCloud', 100, true, 'hard');
    expect(clearedWith('mine')).toEqual(['gustCloud']);
    expect(clearedLevel('mine', 'gustCloud')).toBe('hard');
  });

  it('whitelists the hard wins and the choice', () => {
    const d = validate({ app: 'cumulo', selected: { difficulty: 'insane' }, clearedHard: { night: { auroraCloud: '2026-12-13', evil: 'x' }, nope: {} } });
    expect(d.selected.difficulty).toBe('normal');
    expect(d.clearedHard).toEqual({ night: { auroraCloud: '2026-12-13' } });
    expect(d.cleared.night?.auroraCloud).toBe('2026-12-13');
    expect(validate({ selected: { difficulty: 'hard' } }).selected.difficulty).toBe('hard');
  });
});

describe('difficulty "Extrem" (plan 23)', () => {
  it('opens once every boss has fallen on "Schwer"; until then the choice falls back', () => {
    for (const c of CAMPAIGNS) recordRun(c, 'rainCloud', 1, true);
    saveDifficulty('extreme');
    expect(extremeUnlocked()).toBe(false);
    expect(loadDifficulty()).toBe('hard');
    for (const c of CAMPAIGNS) recordRun(c, 'rainCloud', 1, true, 'hard');
    expect(extremeUnlocked()).toBe(true);
    expect(loadDifficulty()).toBe('extreme');
  });

  it('counts a win on "Extrem" on "Schwer" and "Normal" too, and shows as the highest', () => {
    recordRun('mine', 'gustCloud', 100, true, 'extreme');
    const d = load();
    for (const k of ['cleared', 'clearedHard', 'clearedExtreme'] as const) expect(d[k].mine?.gustCloud, k).toBeTruthy();
    recordRun('mine', 'gustCloud', 100, true, 'hard');
    expect(clearedLevel('mine', 'gustCloud')).toBe('extreme');
  });

  it('whitelists the wins and the choice, and reads saves from before', () => {
    const d = validate({ app: 'cumulo', selected: { difficulty: 'extreme' }, clearedExtreme: { night: { auroraCloud: '2026-12-28', evil: 'x' }, nope: {} } });
    expect(d.selected.difficulty).toBe('extreme');
    expect(d.clearedExtreme).toEqual({ night: { auroraCloud: '2026-12-28' } });
    expect(d.clearedHard.night?.auroraCloud).toBe('2026-12-28');
    expect(d.cleared.night?.auroraCloud).toBe('2026-12-28');
    expect(validate({ clearedHard: { city: { rainCloud: '2026-12-13' } } }).clearedExtreme).toEqual({});
  });
});

describe('difficulty "Einfach" (2026-12-14)', () => {
  const CAMPS = ['city', 'forest', 'mountains', 'ocean', 'mine', 'night', 'prairie'] as const;

  it('is always open and kept as chosen', () => {
    saveDifficulty('easy');
    expect(loadDifficulty()).toBe('easy');
    expect(validate({ selected: { difficulty: 'easy' } }).selected.difficulty).toBe('easy');
  });

  it('records its wins apart: shown as beaten on easy, a higher difficulty wins over it, and they never open "Schwer"', () => {
    for (const c of CAMPS) recordRun(c, 'rainCloud', 100, true, 'easy');
    expect(hardUnlocked()).toBe(false);
    expect(clearedLevel('city', 'rainCloud')).toBe('easy');
    expect(clearedWith('city')).toEqual(['rainCloud']);
    expect(clearedBy('rainCloud')).toHaveLength(CAMPS.length);
    recordRun('city', 'rainCloud', 100, true);
    expect(clearedLevel('city', 'rainCloud')).toBe('normal');
    recordRun('city', 'rainCloud', 100, true, 'easy');
    expect(clearedLevel('city', 'rainCloud')).toBe('normal');
    const d = validate({ clearedEasy: { forest: { hailCloud: '2026-12-14', evil: 'x' }, nope: {} } });
    expect(d.clearedEasy).toEqual({ forest: { hailCloud: '2026-12-14' } });
    expect(d.cleared.forest).toBeUndefined();
  });
});

describe('export, import, delete (plan 09 §3.2 – §3.5)', () => {
  it('round-trips through export and import, replacing everything and offering an undo', () => {
    unlock('hailCloud');
    recordRun('forest', 'rainCloud', 777, true);
    const file = exportSave('1.2.3');
    expect(JSON.parse(file).appVersion).toBe('1.2.3');
    const r = parseImport(file);
    expect(r.ok).toBe(true);
    // a different state on this device
    localStorage.clear();
    unlock('gustCloud');
    if (!r.ok) throw new Error('unexpected');
    expect(r.summary.cleared).toBe(1);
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
      for (const k of ['play', 'about', 'imprint', 'privacy', 'startRun', 'notBeaten']) expect(t[k as keyof typeof t]).toBeTruthy();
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
