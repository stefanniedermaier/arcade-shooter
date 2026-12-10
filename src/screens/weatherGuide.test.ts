import { describe, expect, it } from 'vitest';
import { EXTRA_SIGNS, MODS, SIGNS, BASE_GLYPH } from '../game/cardIcons';
import de from '../i18n/de';
import en from '../i18n/en';

describe('weather guide (Wetterkunde)', () => {
  it('explains every base sign, extra projectile and modifier in both languages', () => {
    for (const lang of [de, en]) {
      const g = lang.glossary;
      for (const m of MODS) expect(g.mod[m]).toBeTruthy();
      for (const s of SIGNS) expect(g.sign[s as keyof typeof g.sign].text).toBeTruthy();
      for (const x of EXTRA_SIGNS) expect(g.extra[x as keyof typeof g.extra]).toBeTruthy();
      for (const w of Object.values(BASE_GLYPH)) expect(g.weapons[w as keyof typeof g.weapons]).toBeTruthy();
    }
    expect(de.glossary.title).toBe('Wetterkunde');
    expect(Object.keys(en.glossary.nav)).toEqual(Object.keys(de.glossary.nav));
  });
});
