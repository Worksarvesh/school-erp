import type en from './locales/en/index.js';

// Typed keys straight from en/*.json: a wrong key in t('ns:key') is a TypeScript error.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof en;
  }
}
