import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  FlaskConical,
  Globe,
  Monitor,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StateView, useTheme, StyleSheet, Text, scaled, MAX_FONT_SCALE } from '@school-erp/ui';
import { fonts } from '@/theme/fonts';

export const SYLLABUS_BLUE = '#2F6FED';

export interface SubjectStyle {
  icon: LucideIcon;
  /** Icon tile colour. */
  tile: string;
}

/** Icon and colours per subject, as in the approved design; other subjects get a fallback. */
const SUBJECT_STYLES: Record<string, SubjectStyle> = {
  Mathematics: { icon: Calculator, tile: '#2F6FED' },
  Science: { icon: FlaskConical, tile: '#22B07D' },
  English: { icon: BookOpen, tile: '#E8466D' },
  'Social Science': { icon: Globe, tile: '#F5871F' },
  Computer: { icon: Monitor, tile: '#7C4DDB' },
};
const FALLBACK_STYLE: SubjectStyle = { icon: BookOpen, tile: '#6366F1' };

export function subjectStyle(name: string): SubjectStyle {
  return SUBJECT_STYLES[name] ?? FALLBACK_STYLE;
}

/**
 * Back arrow, centred purple title and a search button. While searching, the title row turns
 * into a search field; closing it clears the search.
 */
export function SyllabusHeader({
  title,
  testID,
  searching,
  query,
  placeholder,
  onSearchChange,
  onToggleSearch,
}: {
  title: string;
  testID: string;
  searching: boolean;
  query: string;
  placeholder: string;
  onSearchChange: (q: string) => void;
  onToggleSearch: () => void;
}) {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  return (
    <View style={styles.header}>
      <Pressable
        testID={`${testID}-back`}
        accessibilityRole="button"
        accessibilityLabel={t('actions.goBack')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={styles.headerButton}
      >
        <ArrowLeft size={scaled(22)} color={colors.text} />
      </Pressable>
      {searching ? (
        <TextInput
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          testID={`${testID}-search-input`}
          autoFocus
          value={query}
          onChangeText={onSearchChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={placeholder}
          style={styles.searchInput}
          returnKeyType="search"
        />
      ) : (
        <Text style={[styles.title, { color: colors.primary }]} accessibilityRole="header">
          {title}
        </Text>
      )}
      <Pressable
        testID={`${testID}-search`}
        accessibilityRole="button"
        accessibilityLabel={searching ? t('search.close') : t('search.open')}
        onPress={onToggleSearch}
        style={styles.headerButton}
      >
        {searching ? (
          <X size={scaled(20)} color={colors.text} />
        ) : (
          <Search size={scaled(20)} color={colors.text} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: fonts.semibold },
  searchInput: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D4D4D8',
    color: '#111827',
    fontSize: 13,
    fontFamily: fonts.regular,
  },
});

/** Loading spinner, or the load error with Retry, for GET /my-syllabi (null once loaded). */
export function SyllabusLoadState({
  isLoading,
  isError,
  onRetry,
}: {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation('syllabus');
  const { t: tc } = useTranslation();
  if (isLoading) return <StateView state="loading" testID="syllabus-loading" />;
  if (!isError) return null;
  return (
    <StateView
      state="error"
      testID="syllabus-error"
      title={t('error.title')}
      description={t('error.body')}
      actionLabel={tc('actions.retry')}
      onAction={onRetry}
    />
  );
}
