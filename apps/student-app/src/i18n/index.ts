// Hermes may lack Intl.PluralRules, which i18next needs for {{count}} plurals; this polyfills only if missing.
import 'intl-pluralrules';
import { initReactI18next, useTranslation } from 'react-i18next';
import { create } from 'zustand';
import { SecureStorage } from '@school-erp/mobile-core';
import { useMemo } from 'react';
import {
  createI18n,
  DEFAULT_LANGUAGE,
  formatDate,
  formatNumber,
  formatTime,
  isLanguage,
  monthNames,
  weekdayNames,
  type Language,
} from '@school-erp/i18n';

export const i18n = createI18n(DEFAULT_LANGUAGE, initReactI18next);

const STORAGE_KEY = 'app.language';

interface LanguageState {
  language: Language;
  isHydrated: boolean;
  /** Reads the choice saved on this device (English when there is none). */
  hydrate: () => Promise<void>;
  /** Applies at once (no restart) and saves the choice on this device. */
  setLanguage: (language: Language) => Promise<void>;
}

/**
 * The UI language. Default English, never taken from the phone. Saved on the device only:
 * shortcut: student sign-in is mock (no API), so there is no users.preferred_language sync yet;
 * when sign-in uses the API, apply GET /v1/me's preferredLanguage after login and PATCH
 * /v1/me/preferences on change.
 */
export const useLanguage = create<LanguageState>((set) => ({
  language: DEFAULT_LANGUAGE,
  isHydrated: false,
  hydrate: async () => {
    const saved = await SecureStorage.getItem(STORAGE_KEY).catch(() => null);
    const language = isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
    await i18n.changeLanguage(language);
    set({ language, isHydrated: true });
  },
  setLanguage: async (language) => {
    await i18n.changeLanguage(language);
    set({ language });
    await SecureStorage.setItem(STORAGE_KEY, language).catch(() => undefined);
  },
}));

/**
 * Zod messages in this app are keys of validation.json, so a language switch re-translates errors
 * already on screen. Turns one into text; undefined stays undefined.
 */
export function useValidationText() {
  const { t } = useTranslation('validation');
  const translate = t as unknown as (key: string, params?: object) => string;
  return (key: string | undefined, params?: object) => (key ? translate(key, params) : undefined);
}

/** Dates, numbers and month/day names in the UI language (Latin digits); re-renders on a switch. */
export function useFormat() {
  const language = useLanguage((s) => s.language);
  return useMemo(
    () => ({
      language,
      months: monthNames(language),
      monthsShort: monthNames(language, 'short'),
      weekdays: weekdayNames(language),
      weekdaysLong: weekdayNames(language, 'long'),
      weekdaysNarrow: weekdayNames(language, 'narrow'),
      date: (v: Date | string | number, o?: Intl.DateTimeFormatOptions) =>
        formatDate(v, language, o),
      time: (v: Date | string | number, o?: Intl.DateTimeFormatOptions) =>
        formatTime(v, language, o),
      number: (v: number, o?: Intl.NumberFormatOptions) => formatNumber(v, language, o),
      /** "Thursday, October 24" / "गुरुवार, 24 अक्टूबर": word order comes from common:date.long. */
      longDate: (d: Date) =>
        i18n.t('date.long', {
          weekday: weekdayNames(language, 'long')[d.getDay()],
          month: monthNames(language)[d.getMonth()],
          day: d.getDate(),
        }),
    }),
    [language],
  );
}
