import React, { createContext, useContext, type ComponentProps } from 'react';
import { Text as RNText, type StyleProp, type TextStyle } from 'react-native';
import { MAX_FONT_SCALE } from '../theme/responsive.js';

/**
 * Lets an app restyle every Text and Input at once, e.g. a Devanagari font and taller lines for
 * Hindi and Marathi. Without a provider nothing changes, so the English layout stays exact.
 */
export type TextStyleAdjust = (style: StyleProp<TextStyle>) => StyleProp<TextStyle>;
export const TextStyleAdjustContext = createContext<TextStyleAdjust | null>(null);

/** Applies the app's TextStyleAdjust (if any) to a style; use it on raw TextInputs. */
export function useTextStyle(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const adjust = useContext(TextStyleAdjustContext);
  return adjust ? adjust(style) : style;
}

/** React Native's Text, with the phone's font-size setting capped so layouts hold. */
export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} style={useTextStyle(style)} />;
}
