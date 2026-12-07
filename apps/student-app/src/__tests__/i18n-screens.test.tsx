/// <reference types="jest" />
import type { ReactElement } from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider, TextStyleAdjustContext } from '@school-erp/ui';
import { LANGUAGE_NAMES, resources, type Language } from '@school-erp/i18n';
import { i18n, useLanguage } from '@/i18n';
import { devanagariTextStyle } from '@/i18n/devanagari';
import { mockMySyllabi } from '@/mock/syllabus';
import { useSession } from '@/state/session';
import { RoleAwareLoginScreen } from '@/features/auth/screens/RoleAwareLoginScreen';
import { HomeScreen } from '@/features/dashboard/screens/HomeScreen';
import { ProfileScreen } from '@/features/profile/screens/ProfileScreen';
import { SyllabusScreen } from '@/features/syllabus/screens/SyllabusScreen';

type Tree = { [k: string]: string | Tree };
function flatten(tree: Tree, prefix: string, out: Map<string, string>) {
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out.set(key, v);
    else flatten(v, key, out);
  }
}
function catalog(lang: Language) {
  const out = new Map<string, string>();
  for (const [ns, tree] of Object.entries(resources[lang])) flatten(tree as Tree, ns + ':', out);
  return out;
}
const en = catalog('en');

type Node = { props?: Record<string, unknown>; children?: (Node | string)[] | null };
/** Every string on screen: text plus labels a screen reader or placeholder shows. */
function texts(node: Node | Node[] | null, out: string[] = []): string[] {
  if (!node) return out;
  if (Array.isArray(node)) {
    node.forEach((n) => texts(n, out));
    return out;
  }
  for (const p of ['accessibilityLabel', 'placeholder'] as const) {
    if (typeof node.props?.[p] === 'string') out.push(node.props[p] as string);
  }
  const strings = (node.children ?? []).filter((c): c is string => typeof c === 'string');
  if (strings.length) out.push(strings.join(''));
  (node.children ?? []).forEach((c) => typeof c !== 'string' && texts(c, out));
  return out;
}

async function renderIn(lang: Language, ui: ReactElement) {
  return await render(
    <I18nextProvider i18n={i18n}>
      <TextStyleAdjustContext.Provider value={lang === 'en' ? null : devanagariTextStyle}>
        <ThemeProvider initialMode="light">{ui}</ThemeProvider>
      </TextStyleAdjustContext.Provider>
    </I18nextProvider>,
  );
}

const SCREENS: [string, () => ReactElement, 'student' | 'parent'][] = [
  ['sign-in', () => <RoleAwareLoginScreen />, 'student'],
  ['home (student)', () => <HomeScreen />, 'student'],
  ['home (parent)', () => <HomeScreen />, 'parent'],
  ['profile', () => <ProfileScreen />, 'student'],
  ['syllabus (student)', () => <SyllabusScreen />, 'student'],
  ['syllabus (parent)', () => <SyllabusScreen />, 'parent'],
];

describe.each<Language>(['hi', 'mr'])('screens in %s', (lang) => {
  const translated = catalog(lang);
  // English UI texts that this language translates differently: none may be left on screen.
  // The language picker names every language in its own script ("English"), on purpose.
  const ownScript = new Set(Object.values(LANGUAGE_NAMES));
  const english = new Set(
    [...en]
      .filter(([k, v]) => v.length > 2 && translated.get(k) !== v && !ownScript.has(v))
      .map(([, v]) => v),
  );
  const keyPaths = new Set([...en.keys()].flatMap((k) => [k, k.slice(k.indexOf(':') + 1)]));
  // School data stays as the school typed it (subject names such as "Mathematics").
  const data = new Set(mockMySyllabi.items.map((s) => s.subjectName));

  beforeAll(async () => {
    await act(() => useLanguage.getState().setLanguage(lang));
  });

  it.each(SCREENS)('%s shows no raw keys or English UI text', async (_name, make, role) => {
    useSession.setState({ role, isHydrated: true });
    await renderIn(lang, make());
    const shown = texts(screen.toJSON() as Node | Node[]);
    expect(shown.length).toBeGreaterThan(3);
    expect(shown.filter((s) => keyPaths.has(s))).toEqual([]);
    expect(shown.filter((s) => english.has(s) && !data.has(s))).toEqual([]);
    expect(shown.some((s) => /[ऀ-ॿ]/.test(s))).toBe(true);
  });

  it('Home banner leaves out Assignments while that module is off', async () => {
    useSession.setState({ role: 'student', isHydrated: true });
    await renderIn(lang, <HomeScreen />);
    const shown = texts(screen.toJSON() as Node | Node[]);
    expect(shown).toContain(i18n.t('dashboard:hero.subtitleNoAssignments'));
    expect(shown).not.toContain(i18n.t('dashboard:hero.subtitle'));
  });
});
