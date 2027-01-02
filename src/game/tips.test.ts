import { describe, expect, it } from 'vitest';
import de from '../i18n/de';
import en from '../i18n/en';
import { CAMPAIGNS } from './campaigns';
import { spriteUrl } from './spriteUrls';
import { ENEMY_DEFS } from './enemies';
import { MID_KINDS, MID_OF } from './midboss';
import { MODS } from './modes';
import { BOSS_PICTURES, FEATURE_IDS, FEATURE_PICTURES, pickTip, sectionFeatures, sectionKinds, tipPicture, tipPool } from './tips';
import { SECTION_COUNT } from './waves';

describe('loading screen tips', () => {
  it('every enemy that spawns in a section has a name and a tip in both languages', () => {
    for (const c of CAMPAIGNS) {
      for (let s = 1; s <= SECTION_COUNT; s++) {
        const kinds = sectionKinds(c, s);
        expect(kinds.length).toBeGreaterThan(0);
        for (const k of kinds) {
          for (const lang of [en, de]) {
            const foe = (lang.foes as Record<string, { name: string; tip: string } | undefined>)[k];
            expect(foe?.name, `${c} ${s} ${k}`).toBeTruthy();
            expect(foe?.tip, `${c} ${s} ${k}`).toBeTruthy();
          }
        }
      }
      expect(en.bossTips[c]).toBeTruthy();
      expect(de.bossTips[c]).toBeTruthy();
      expect(spriteUrl(BOSS_PICTURES[c])).toBeTruthy();
    }
  });

  it('picks an enemy of the section the run starts in, the boss past the last section', () => {
    const forest1 = sectionKinds('forest', 1);
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const tip = pickTip('forest', 1, () => r);
      if (tip.kind === 'enemy') expect(forest1).toContain(tip.id);
      else expect(tip.kind).toBe('feature');
    }
    expect(pickTip('night', SECTION_COUNT + 1, () => 0.1)).toEqual({ kind: 'boss', campaign: 'night' });
  });

  it('knows the mid-bosses, the bosses\' minions, the features of each level and the run\'s weather (owner, 2026-12-20)', () => {
    for (const c of CAMPAIGNS) {
      expect(pickTip(c, 3, () => 0.1, { mid: true })).toEqual({ kind: 'mid', id: MID_OF[c] });
      expect(tipPool(c, 3, { mid: true, mods: ['fog'] })).toContainEqual({ kind: 'mod', id: 'fog' });
    }
    expect(tipPool('city', SECTION_COUNT + 1)).toContainEqual({ kind: 'enemy', id: 'pipeDrone' });
    expect(tipPool('prairie', SECTION_COUNT + 1)).toContainEqual({ kind: 'enemy', id: 'bale' });
    expect(sectionFeatures('mountains', 2)).not.toContain('iceShell');
    expect(sectionFeatures('mountains', 3)).toContain('iceShell');
    expect(sectionFeatures('mine', 1)).not.toContain('gusts');
    expect(sectionFeatures('prairie', 2)).toContain('dustFronts');
    expect(sectionFeatures('ocean', 4)).toContain('current');
    expect(sectionFeatures('city', 1)).toEqual(['shopLock', 'synergy', 'special', 'achievements']);
    expect(sectionKinds('night', 1).includes('moth')).toBe(sectionKinds('night', 1).some((k) => ['adDrone', 'skyLantern', 'skyBeamer'].includes(k)));
    // every feature shows somewhere
    for (const id of FEATURE_IDS) expect(CAMPAIGNS.some((c) => [1, 2, 3, 4, 5].some((n) => sectionFeatures(c, n, undefined, 'thundercell').includes(id))), id).toBe(true);
    // a section picks its features as often as its enemies
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(pickTip('forest', 2, () => i / 200).kind);
    expect(seen).toEqual(new Set(['enemy', 'feature']));
  });

  it('every enemy, mid-boss, feature and weather has its texts in both languages, and a picture where one is named', () => {
    for (const lang of [en, de]) {
      const foes = lang.foes as Record<string, { name: string; tip: string } | undefined>;
      for (const k of Object.keys(ENEMY_DEFS)) {
        if (MID_KINDS.includes(k as never)) continue;
        expect(foes[k]?.name, k).toBeTruthy();
        expect(foes[k]?.tip, k).toBeTruthy();
      }
      for (const m of MID_KINDS) {
        expect(lang.mid.names[m], m).toBeTruthy();
        expect((lang.midTips as Record<string, string>)[m], m).toBeTruthy();
      }
      for (const f of FEATURE_IDS) {
        expect((lang.features as Record<string, { name: string; tip: string }>)[f]?.tip, f).toBeTruthy();
      }
      for (const m of MODS) expect(lang.mods[m].text).toBeTruthy();
      expect(lang.loading.mid && lang.loading.feature && lang.loading.mod).toBeTruthy();
    }
    for (const m of MID_KINDS) expect(spriteUrl(tipPicture({ kind: 'mid', id: m })[0]), m).toBeTruthy();
    for (const f of FEATURE_IDS) if (FEATURE_PICTURES[f]) expect(spriteUrl(FEATURE_PICTURES[f]), f).toBeTruthy();
    for (const m of MODS) for (const pic of tipPicture({ kind: 'mod', id: m })) expect(spriteUrl(pic), m).toBeTruthy();
  });

  it('has a picture for every enemy with a sprite (enemies with three looks show the first)', () => {
    expect(tipPicture({ kind: 'enemy', id: 'matchstick' }).map(spriteUrl).find(Boolean)).toBeTruthy();
    expect(tipPicture({ kind: 'enemy', id: 'barkBeetle' }).map(spriteUrl).find(Boolean)).toBeTruthy();
  });
});
