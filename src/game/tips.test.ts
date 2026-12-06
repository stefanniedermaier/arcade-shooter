import { describe, expect, it } from 'vitest';
import de from '../i18n/de';
import en from '../i18n/en';
import { CAMPAIGNS } from './campaigns';
import { spriteUrl } from './spriteUrls';
import { BOSS_PICTURES, pickTip, sectionKinds, tipPicture } from './tips';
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
      expect(tip.kind).toBe('enemy');
      if (tip.kind === 'enemy') expect(forest1).toContain(tip.id);
    }
    expect(pickTip('night', SECTION_COUNT + 1)).toEqual({ kind: 'boss', campaign: 'night' });
  });

  it('has a picture for every enemy with a sprite (enemies with three looks show the first)', () => {
    expect(tipPicture({ kind: 'enemy', id: 'matchstick' }).map(spriteUrl).find(Boolean)).toBeTruthy();
    expect(tipPicture({ kind: 'enemy', id: 'barkBeetle' }).map(spriteUrl).find(Boolean)).toBeTruthy();
  });
});
