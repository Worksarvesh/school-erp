import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import type { TextStyleAdjust } from '@school-erp/ui';

// Plus Jakarta Sans has no Devanagari glyphs: Hindi and Marathi use Noto Sans Devanagari, same weight.
const FAMILY: Record<string, string> = {
  PlusJakartaSans_400Regular: 'NotoSansDevanagari_400Regular',
  PlusJakartaSans_500Medium: 'NotoSansDevanagari_500Medium',
  PlusJakartaSans_600SemiBold: 'NotoSansDevanagari_600SemiBold',
  PlusJakartaSans_700Bold: 'NotoSansDevanagari_700Bold',
};

// Matras above and below (ि ी ु ्र) need about 1.5x the font size, or they are clipped.
const MIN_LINE_HEIGHT = 1.5;

/** Text style for hi/mr. English never goes through this, so its layout is unchanged. */
export const devanagariTextStyle: TextStyleAdjust = (style: StyleProp<TextStyle>) => {
  const flat = StyleSheet.flatten(style) ?? {};
  const fontFamily = flat.fontFamily
    ? (FAMILY[flat.fontFamily] ?? flat.fontFamily)
    : flat.fontFamily;
  const fontSize = flat.fontSize ?? 14;
  const lineHeight =
    flat.lineHeight !== undefined
      ? Math.max(flat.lineHeight, Math.round(fontSize * MIN_LINE_HEIGHT))
      : undefined;
  return { ...flat, fontFamily, lineHeight };
};
