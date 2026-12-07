import { Fragment } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from '@school-erp/ui';
import { LANGUAGE_NAMES, LANGUAGE_SHORT_NAMES, SUPPORTED_LANGUAGES } from '@school-erp/i18n';
import { useLanguage } from './index';

/** "EN | हि | मरा" for the sign-in screen; the choice applies at once and is kept on the device. */
export function LanguageSwitch({ color, activeColor }: { color: string; activeColor: string }) {
  const { t } = useTranslation();
  const language = useLanguage((s) => s.language);
  const setLanguage = useLanguage((s) => s.setLanguage);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('language.title')}
      style={styles.row}
    >
      {SUPPORTED_LANGUAGES.map((lang, i) => (
        <Fragment key={lang}>
          {i > 0 ? <Text style={[styles.separator, { color }]}>|</Text> : null}
          <Pressable
            testID={`language-${lang}`}
            accessibilityRole="radio"
            accessibilityLabel={LANGUAGE_NAMES[lang]}
            accessibilityState={{ checked: language === lang }}
            hitSlop={8}
            onPress={() => void setLanguage(lang)}
          >
            <Text
              style={[
                styles.item,
                language === lang
                  ? { color: activeColor, fontWeight: '700' }
                  : { color, fontWeight: '500' },
              ]}
            >
              {LANGUAGE_SHORT_NAMES[lang]}
            </Text>
          </Pressable>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  item: { fontSize: 13 },
  separator: { fontSize: 13, opacity: 0.4 },
});
