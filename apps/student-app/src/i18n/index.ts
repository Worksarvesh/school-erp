// Hermes may lack Intl.PluralRules, which i18next needs for {{count}} plurals; this polyfills only if missing.
import 'intl-pluralrules';
import { initReactI18next, useTranslation } from 'react-i18next';
import { create } from 'zustand';
import { SecureStorage, useAuthStore } from '@school-erp/mobile-core';
import { useMemo } from 'react';
import {
  createI18n,
  DEFAULT_LANGUAGE,
  formatDate,
  formatNumber,
  formatTime,
  isLanguage,
  languageAfterSignIn,
  monthNames,
  weekdayNames,
  type Language,
} from '@school-erp/i18n';

export const i18n = createI18n(DEFAULT_LANGUAGE, initReactI18next);

const STORAGE_KEY = 'app.language';
// Set when the language is picked while signed out (sign-in screen); cleared by afterSignIn.
const PICKED_SIGNED_OUT_KEY = 'app.language.pickedSignedOut';

interface LanguageState {
  language: Language;
  /** Picked on the sign-in screen and not yet applied to the account. */
  pickedWhileSignedOut: boolean;
  isHydrated: boolean;
  /** Reads the choice saved on this device (English when there is none). */
  hydrate: () => Promise<void>;
  /** Applies at once (no restart) and saves the choice on this device. */
  setLanguage: (language: Language) => Promise<void>;
  /**
   * Call right after a successful sign-in, before the session is set. `server` is the account's
   * saved language (null while sign-in is mock). Returns whether the language must be saved to the
   * account.
   */
  afterSignIn: (server?: Language | null) => Promise<{ language: Language; saveToServer: boolean }>;
}

/** The UI language. Default English, never taken from the phone; saved on the device. */
export const useLanguage = create<LanguageState>((set, get) => ({
  language: DEFAULT_LANGUAGE,
  pickedWhileSignedOut: false,
  isHydrated: false,
  hydrate: async () => {
    const [saved, picked] = await Promise.all([
      SecureStorage.getItem(STORAGE_KEY).catch(() => null),
      SecureStorage.getItem(PICKED_SIGNED_OUT_KEY).catch(() => null),
    ]);
    const language = isLanguage(saved) ? saved : DEFAULT_LANGUAGE;
    await i18n.changeLanguage(language);
    set({ language, pickedWhileSignedOut: picked === 'true', isHydrated: true });
  },
  setLanguage: async (language) => {
    await i18n.changeLanguage(language);
    const signedOut = !useAuthStore.getState().isAuthenticated;
    set(signedOut ? { language, pickedWhileSignedOut: true } : { language });
    await Promise.all([
      SecureStorage.setItem(STORAGE_KEY, language),
      signedOut ? SecureStorage.setItem(PICKED_SIGNED_OUT_KEY, 'true') : null,
    ]).catch(() => undefined);
    // TODO(server sync): when signed in, PATCH /v1/me/preferences { preferredLanguage: language }.
  },
  afterSignIn: async (server = null) => {
    const result = languageAfterSignIn({
      local: get().language,
      pickedWhileSignedOut: get().pickedWhileSignedOut,
      server,
    });
    // TODO(server sync): student sign-in is mock today. When it uses the API, pass GET /v1/me's
    // preferredLanguage as `server`, and when result.saveToServer is true PATCH
    // /v1/me/preferences { preferredLanguage: result.language }, so a sign-in-screen pick is
    // saved to the account instead of being overwritten by its default 'en'.
    await i18n.changeLanguage(result.language);
    set({ language: result.language, pickedWhileSignedOut: false });
    await Promise.all([
      SecureStorage.setItem(STORAGE_KEY, result.language),
      SecureStorage.removeItem(PICKED_SIGNED_OUT_KEY),
    ]).catch(() => undefined);
    return result;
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
