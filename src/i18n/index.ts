import { createI18n } from 'vue-i18n';
import de from './de';
import en from './en';

export type Locale = 'de' | 'en';
export const LOCALES: Locale[] = ['de', 'en'];

/** Device language by default; German and English only, English as fallback. */
export function detectLocale(languages: readonly string[]): Locale {
  for (const lang of languages) {
    const base = lang.toLowerCase().split('-')[0];
    if (base === 'de' || base === 'en') return base;
  }
  return 'en';
}

export function createAppI18n(locale: Locale) {
  return createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { de, en } });
}
