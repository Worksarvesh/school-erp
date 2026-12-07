import i18next, { type Module, type i18n } from 'i18next';
import en from './locales/en/index.js';
import hi from './locales/hi/index.js';
import mr from './locales/mr/index.js';

export const SUPPORTED_LANGUAGES = ['en', 'hi', 'mr'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'en';

/** Each language named in its own script, for pickers. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी',
};
export const LANGUAGE_SHORT_NAMES: Record<Language, string> = { en: 'EN', hi: 'हि', mr: 'मरा' };

export const resources = { en, hi, mr };
export const NAMESPACES = Object.keys(en) as (keyof typeof en)[];

export function isLanguage(value: unknown): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language);
}

/** A ready, synchronous i18next instance. Pass plugins such as react-i18next's `initReactI18next`. */
export function createI18n(lng: Language = DEFAULT_LANGUAGE, ...plugins: Module[]): i18n {
  const instance = i18next.createInstance();
  plugins.forEach((p) => instance.use(p));
  void instance.init({
    resources,
    lng,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    ns: NAMESPACES,
    defaultNS: 'common',
    interpolation: { escapeValue: false }, // React and the DOM translator escape on their own
    initAsync: false,
  });
  return instance;
}

/**
 * The language to use right after sign-in. A pick made while signed out (the sign-in screen) beats
 * the account's saved language and must be saved to the account: the School App lost such picks
 * because the server's default 'en' overwrote them. Without such a pick the account's value wins.
 */
export function languageAfterSignIn(input: {
  local: Language;
  pickedWhileSignedOut: boolean;
  server: Language | null;
}): { language: Language; saveToServer: boolean } {
  const { local, pickedWhileSignedOut, server } = input;
  if (pickedWhileSignedOut) return { language: local, saveToServer: local !== server };
  return { language: server ?? local, saveToServer: false };
}
