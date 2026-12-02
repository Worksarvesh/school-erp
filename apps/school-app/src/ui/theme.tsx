import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { getJson, setJson } from '@/core/storage/kv';

/**
 * Staff app design tokens, from the HTML prototype (`school prototype/*.css`): a warm paper
 * background, a navy header and four accent colours (c1-c4) per scheme, light and dark.
 */
export interface Palette {
  bg: string;
  card: string;
  ink: string;
  mut: string;
  line: string;
  hov: string;
  hdr: string;
  ok: string;
  okBg: string;
  bad: string;
  badBg: string;
  warn: string;
  warnBg: string;
  info: string;
  infoBg: string;
  on: string;
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  brass: string;
}

const BASE_LIGHT: Palette = {
  bg: '#F5F3EE',
  card: '#FFFFFF',
  ink: '#1B2430',
  mut: '#6B7380',
  line: '#E4E0D8',
  hov: '#F0EDE6',
  hdr: '#1F3A5F',
  ok: '#2F7D5B',
  okBg: '#E3F1EA',
  bad: '#B3392F',
  badBg: '#F7E4E2',
  warn: '#9A6A1C',
  warnBg: '#F6ECD9',
  info: '#2A6F9A',
  infoBg: '#E2EEF6',
  on: '#FFFFFF',
  c1: '#1F3A5F',
  c2: '#1E6B6B',
  c3: '#5B6B2E',
  c4: '#9A6A1C',
  brass: '#D9B26A',
};

const BASE_DARK: Palette = {
  bg: '#12161C',
  card: '#1A2029',
  ink: '#ECE8E1',
  mut: '#9AA1AC',
  line: '#2A313C',
  hov: '#222934',
  hdr: '#16202F',
  ok: '#6CC3A0',
  okBg: '#173328',
  bad: '#E58A80',
  badBg: '#3A1E1C',
  warn: '#E0B15A',
  warnBg: '#3A2E17',
  info: '#7DB9E0',
  infoBg: '#17293A',
  on: '#12161C',
  c1: '#8FB0E0',
  c2: '#6FC0C0',
  c3: '#B3C477',
  c4: '#E0B15A',
  brass: '#D9B26A',
};

type SchemeOverride = Partial<Palette>;

export const SCHEMES = {
  navy: {
    name: 'Navy and brass',
    swatch: ['#1F3A5F', '#1E6B6B', '#5B6B2E', '#9A6A1C'],
    light: {},
    dark: {},
  },
  forest: {
    name: 'Forest',
    swatch: ['#1E5B43', '#2F6F7A', '#6B7A2B', '#A56A1B'],
    light: {
      bg: '#F2F4EF',
      hov: '#EAEEE6',
      line: '#DDE3D8',
      hdr: '#1E4D3A',
      c1: '#1E5B43',
      c2: '#2F6F7A',
      c3: '#6B7A2B',
      c4: '#A56A1B',
    },
    dark: {
      bg: '#101612',
      card: '#172019',
      hov: '#1E2A22',
      line: '#25322A',
      hdr: '#14231C',
      c1: '#7FCBA0',
      c2: '#77BEC8',
      c3: '#B9C97A',
      c4: '#E0B15A',
    },
  },
  maroon: {
    name: 'Maroon',
    swatch: ['#8A2D43', '#9A5B1E', '#6E5A2B', '#2F6F6A'],
    light: {
      bg: '#F7F2EE',
      hov: '#F1E9E3',
      line: '#E8DDD5',
      hdr: '#6B2433',
      c1: '#8A2D43',
      c2: '#9A5B1E',
      c3: '#6E5A2B',
      c4: '#2F6F6A',
    },
    dark: {
      bg: '#161011',
      card: '#1F1719',
      hov: '#2A1F22',
      line: '#35272B',
      hdr: '#2A1218',
      c1: '#E59AAB',
      c2: '#E0B27A',
      c3: '#C9BB7C',
      c4: '#7FC4BD',
    },
  },
  indigo: {
    name: 'Indigo',
    swatch: ['#4B3FA0', '#2A6F9A', '#3F7D5A', '#A0641F'],
    light: {
      bg: '#F4F3F8',
      hov: '#EDEBF4',
      line: '#E2E0EC',
      hdr: '#3A2F6B',
      c1: '#4B3FA0',
      c2: '#2A6F9A',
      c3: '#3F7D5A',
      c4: '#A0641F',
    },
    dark: {
      bg: '#11101D',
      card: '#181730',
      hov: '#211F3B',
      line: '#2A2848',
      hdr: '#1A1735',
      c1: '#A99BF0',
      c2: '#7DB9E0',
      c3: '#7CCBA0',
      c4: '#E0B15A',
    },
  },
  graphite: {
    name: 'Graphite and saffron',
    swatch: ['#2B2F36', '#5A6270', '#7A6A4F', '#C2791C'],
    light: {
      bg: '#F4F4F2',
      hov: '#ECECE9',
      line: '#E0E0DC',
      hdr: '#2B2F36',
      c1: '#2B2F36',
      c2: '#5A6270',
      c3: '#7A6A4F',
      c4: '#C2791C',
    },
    dark: {
      bg: '#121315',
      card: '#1A1C1F',
      hov: '#212429',
      line: '#2A2D32',
      hdr: '#1A1C20',
      c1: '#D5D9E0',
      c2: '#A9B1BD',
      c3: '#CDBFA3',
      c4: '#F0A94A',
    },
  },
} satisfies Record<
  string,
  { name: string; swatch: string[]; light: SchemeOverride; dark: SchemeOverride }
>;

export type SchemeKey = keyof typeof SCHEMES;
export type ThemeMode = 'system' | 'light' | 'dark';
export type Accent = 'c1' | 'c2' | 'c3' | 'c4';

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: "'Source Serif 4', Georgia, serif",
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: "'Public Sans', system-ui, sans-serif",
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'Menlo, Consolas, monospace',
  }),
};

interface ThemeValue {
  c: Palette;
  dark: boolean;
  scheme: SchemeKey;
  mode: ThemeMode;
  setScheme: (s: SchemeKey) => void;
  setMode: (m: ThemeMode) => void;
}

const Ctx = createContext<ThemeValue | null>(null);
const PREF_KEY = 'school_app_theme';

export function StaffThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [scheme, setSchemeState] = useState<SchemeKey>('navy');
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    void getJson<{ scheme?: SchemeKey; mode?: ThemeMode }>(PREF_KEY).then((p) => {
      if (p?.scheme && p.scheme in SCHEMES) setSchemeState(p.scheme);
      if (p?.mode) setModeState(p.mode);
    });
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
    const s = SCHEMES[scheme];
    const c = { ...(dark ? BASE_DARK : BASE_LIGHT), ...(dark ? s.dark : s.light) } as Palette;
    const save = (next: { scheme: SchemeKey; mode: ThemeMode }) => void setJson(PREF_KEY, next);
    return {
      c,
      dark,
      scheme,
      mode,
      setScheme: (next) => {
        setSchemeState(next);
        save({ scheme: next, mode });
      },
      setMode: (next) => {
        setModeState(next);
        save({ scheme, mode: next });
      },
    };
  }, [scheme, mode, system]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): ThemeValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useT must be used inside StaffThemeProvider');
  return v;
}
