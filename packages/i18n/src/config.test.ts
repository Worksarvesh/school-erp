import { describe, expect, it } from 'vitest';
import { languageAfterSignIn } from './config.js';

describe('languageAfterSignIn', () => {
  it('keeps a sign-in-screen pick over the server default and saves it', () => {
    expect(languageAfterSignIn({ local: 'mr', pickedWhileSignedOut: true, server: 'en' })).toEqual({
      language: 'mr',
      saveToServer: true,
    });
  });

  it('keeps a sign-in-screen pick when the server has no value yet', () => {
    expect(languageAfterSignIn({ local: 'hi', pickedWhileSignedOut: true, server: null })).toEqual({
      language: 'hi',
      saveToServer: true,
    });
  });

  it('does not save again when the pick already matches the server', () => {
    expect(languageAfterSignIn({ local: 'hi', pickedWhileSignedOut: true, server: 'hi' })).toEqual({
      language: 'hi',
      saveToServer: false,
    });
  });

  it('takes the account language when nothing was picked while signed out', () => {
    expect(languageAfterSignIn({ local: 'en', pickedWhileSignedOut: false, server: 'mr' })).toEqual(
      { language: 'mr', saveToServer: false },
    );
  });

  it('keeps the device language when there is neither a pick nor a server value', () => {
    expect(languageAfterSignIn({ local: 'hi', pickedWhileSignedOut: false, server: null })).toEqual(
      { language: 'hi', saveToServer: false },
    );
  });
});
