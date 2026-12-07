/// <reference types="jest" />
import { SecureStorage, useAuthStore } from '@school-erp/mobile-core';

import type * as I18nIndex from './index';

type I18nModule = typeof I18nIndex;

/** A fresh copy of the language module, as after an app restart (storage is kept). */
function restart(): I18nModule {
  let mod!: I18nModule;
  jest.isolateModules(() => {
    mod = jest.requireActual<I18nModule>('./index');
  });
  return mod;
}

const signedIn = (value: boolean) =>
  (useAuthStore as unknown as { setState: (p: object) => void }).setState({
    isAuthenticated: value,
  });

beforeEach(async () => {
  (globalThis as unknown as { __secureStore: Map<string, string> }).__secureStore.clear();
  signedIn(false);
});

describe('language persistence', () => {
  it('starts in English when nothing was chosen', async () => {
    const { useLanguage, i18n } = restart();
    await useLanguage.getState().hydrate();
    expect(useLanguage.getState().language).toBe('en');
    expect(i18n.language).toBe('en');
  });

  it('applies a choice at once and restores it after a restart', async () => {
    const first = restart();
    await first.useLanguage.getState().hydrate();
    await first.useLanguage.getState().setLanguage('mr');
    expect(first.i18n.t('tabs.home')).toBe('होम');
    expect(first.i18n.t('auth:login.signIn')).not.toBe('Sign In');

    const second = restart();
    await second.useLanguage.getState().hydrate();
    expect(second.useLanguage.getState().language).toBe('mr');
    expect(second.i18n.language).toBe('mr');
  });

  it('ignores an unknown stored value', async () => {
    await SecureStorage.setItem('app.language', 'fr');
    const { useLanguage } = restart();
    await useLanguage.getState().hydrate();
    expect(useLanguage.getState().language).toBe('en');
  });
});

describe('sign-in-screen pick', () => {
  it('survives sign-in and is flagged for saving to the account', async () => {
    const { useLanguage } = restart();
    await useLanguage.getState().hydrate();
    await useLanguage.getState().setLanguage('hi'); // signed out: the sign-in screen
    expect(useLanguage.getState().pickedWhileSignedOut).toBe(true);

    // The account's default 'en' must not overwrite the pick.
    const result = await useLanguage.getState().afterSignIn('en');
    expect(result).toEqual({ language: 'hi', saveToServer: true });
    expect(useLanguage.getState().language).toBe('hi');
    expect(useLanguage.getState().pickedWhileSignedOut).toBe(false);
    expect(await SecureStorage.getItem('app.language.pickedSignedOut')).toBeNull();
  });

  it('survives an app restart between the pick and sign-in', async () => {
    const before = restart();
    await before.useLanguage.getState().hydrate();
    await before.useLanguage.getState().setLanguage('mr');

    const after = restart();
    await after.useLanguage.getState().hydrate();
    expect(await after.useLanguage.getState().afterSignIn('en')).toEqual({
      language: 'mr',
      saveToServer: true,
    });
  });

  it('takes the account language when nothing was picked on the sign-in screen', async () => {
    const { useLanguage } = restart();
    await useLanguage.getState().hydrate();
    expect(await useLanguage.getState().afterSignIn('mr')).toEqual({
      language: 'mr',
      saveToServer: false,
    });
    expect(useLanguage.getState().language).toBe('mr');
  });

  it('a change made while signed in is not treated as a sign-in-screen pick', async () => {
    const { useLanguage } = restart();
    await useLanguage.getState().hydrate();
    signedIn(true);
    await useLanguage.getState().setLanguage('hi');
    expect(useLanguage.getState().pickedWhileSignedOut).toBe(false);
  });
});
