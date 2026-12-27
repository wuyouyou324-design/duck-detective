import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { LocaleCode } from '../types/game';
import { SUPPORTED_LOCALES } from '../types/game';

import en from './locales/en/translation.json';
import zhTW from './locales/zh-TW/translation.json';
import zhCN from './locales/zh-CN/translation.json';
import ja from './locales/ja/translation.json';
import ko from './locales/ko/translation.json';
import vi from './locales/vi/translation.json';
import th from './locales/th/translation.json';
import es from './locales/es/translation.json';
import fr from './locales/fr/translation.json';
import de from './locales/de/translation.json';

export const resources = {
  en: { translation: en },
  'zh-TW': { translation: zhTW },
  'zh-CN': { translation: zhCN },
  ja: { translation: ja },
  ko: { translation: ko },
  vi: { translation: vi },
  th: { translation: th },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
};

export function detectBrowserLocale(): LocaleCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of candidates) {
    if (!raw) continue;
    const lower = raw.toLowerCase();
    if (lower.startsWith('zh-tw') || lower.startsWith('zh-hk') || lower.startsWith('zh-hant')) return 'zh-TW';
    if (lower.startsWith('zh')) return 'zh-CN';
    const prefix = lower.split('-')[0];
    const matched = SUPPORTED_LOCALES.find((l) => l.code.toLowerCase() === lower || l.code.toLowerCase() === prefix);
    if (matched) return matched.code;
  }
  return 'en';
}

export async function initI18n(preferredLocale?: LocaleCode): Promise<LocaleCode> {
  const initial = preferredLocale ?? detectBrowserLocale();
  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: initial,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
      returnNull: false,
      returnEmptyString: false,
    });
  } else if (i18n.language !== initial) {
    await i18n.changeLanguage(initial);
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = initial;
  }
  return initial;
}

export async function changeAppLanguage(locale: LocaleCode): Promise<void> {
  await i18n.changeLanguage(locale);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

export default i18n;
