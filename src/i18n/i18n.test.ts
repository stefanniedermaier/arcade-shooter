import { describe, expect, it } from 'vitest';
import de from './de';
import en from './en';
import { detectLocale } from './index';
import { CAMPAIGNS } from '../game/campaigns';

describe('i18n', () => {
  it('German and English have the same keys', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });

  it('the share text names every boss in lower case inside the sentence (2026-12-15: no capital "Der" mid-sentence)', () => {
    for (const c of CAMPAIGNS) {
      expect(de.share.bossIn[c]).toMatch(/^den /);
      expect(en.share.bossIn[c]).toBe(en.campaignBosses[c].replace(/^The /, 'the '));
    }
  });

  it('detects the device language and falls back to English', () => {
    expect(detectLocale(['de-AT', 'en'])).toBe('de');
    expect(detectLocale(['fr-FR', 'en-GB'])).toBe('en');
    expect(detectLocale(['fr-FR'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });
});
