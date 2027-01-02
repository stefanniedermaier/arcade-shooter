import { describe, expect, it } from 'vitest';
import { EXTRA_SIGNS, MODS, SIGNS, BASE_GLYPH } from '../game/cardIcons';
import { SYNERGY_IDS, cardsFor, offerCards, synergyRecipes, type Levels } from '../game/cards';
import { ALL_AVATARS } from '../game/save';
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

  it('lists exactly the cards the shop can offer a cloud', () => {
    const builds: Levels[] = [{}, { drizzleVeil: 1 }, { snowFlurry: 1, drizzleVeil: 1 }, { snowFlurry: 1, drizzleVeil: 1, heatLightning: 1, hailShower: 1 }];
    for (const a of ALL_AVATARS) {
      // a large offer holds the whole pool; the cards of a build itself are offered too, as further levels
      const shop = new Set(builds.flatMap((b) => offerCards(b, () => 0.5, 200, undefined, a, 5).map((c) => c.id)));
      expect(cardsFor(a).map((c) => c.id).sort(), a).toEqual([...shop].sort());
    }
    const ids = (a: (typeof ALL_AVATARS)[number]) => cardsFor(a).map((c) => c.id);
    expect(ids('hailCloud')).not.toContain('hailShower');
    expect(ids('tornadoCloud')).not.toContain('whirlwind');
    expect(ids('acidCloud')).not.toContain('acidShower');
    expect(ids('virgaCloud')).not.toContain('dryShower');
  });

  it('every synergy’s card is on its cloud’s list', () => {
    for (const s of SYNERGY_IDS) for (const [a, card] of synergyRecipes(s)) expect(cardsFor(a).map((c) => c.id), `${s} ${a}`).toContain(card);
  });

  it('counts the clouds right in the shared picture', () => {
    expect(ALL_AVATARS).toHaveLength(14);
    expect(de.share.startLine).toContain('vierzehn Wolken');
    expect(en.share.startLine).toContain('fourteen clouds');
  });
});
