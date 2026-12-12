import { useServerWaking } from '@school-erp/mobile-core';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from '@school-erp/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts } from '@/theme/fonts';

/**
 * While a request waits for the school's server to start (one retry after a timeout or 502/503,
 * packages/mobile-core client), a calm note at the top instead of an error.
 */
export function ServerWakingBanner() {
  const waking = useServerWaking((s) => s.count > 0);
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  if (!waking) return null;
  return (
    <View
      testID="server-waking"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[styles.bar, { top: top + 8 }]}
    >
      <ActivityIndicator size="small" color="#FFFFFF" />
      <Text style={styles.text}>{t('app.connecting')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#4B18AA',
  },
  text: { flex: 1, color: '#FFFFFF', fontSize: 14, fontFamily: fonts.semibold },
});
