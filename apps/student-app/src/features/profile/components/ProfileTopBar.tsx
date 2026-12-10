import { ArrowLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { fonts } from '@/theme/fonts';

/** White top bar with a back arrow and a centred violet title (approved Profile design). */
export function ProfileTopBar({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.bar}>
      <Pressable
        testID="profile-back"
        accessibilityRole="button"
        accessibilityLabel={t('actions.goBack')}
        hitSlop={12}
        onPress={onBack}
        style={styles.back}
      >
        <ArrowLeft size={scaled(26)} color="#111827" />
      </Pressable>
      <Text
        accessibilityRole="header"
        style={styles.title}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {title}
      </Text>
      <View style={styles.back} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  back: { width: 32, alignItems: 'flex-start' },
  title: {
    flex: 1,
    textAlign: 'center',
    color: '#4B18AA',
    fontSize: 19,
    lineHeight: 24,
    fontFamily: fonts.bold,
  },
});
