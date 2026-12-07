import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, StyleSheet, Text, scaled } from '@school-erp/ui';
import { useFormat } from '@/i18n';
import { fonts } from '@/theme/fonts';

/** Pill colours used in turn on exam cards, as in the approved design. */
export const PILL_PALETTE: readonly { bg: string; fg: string }[] = [
  { bg: '#FEE2E2', fg: '#DC2626' },
  { bg: '#EDE9FE', fg: '#7C3AED' },
  { bg: '#DCFCE7', fg: '#16A34A' },
  { bg: '#FFEDD5', fg: '#EA580C' },
  { bg: '#DBEAFE', fg: '#2563EB' },
];

export function pillColors(index: number): { bg: string; fg: string } {
  return PILL_PALETTE[index % PILL_PALETTE.length] ?? { bg: '#EDE9FE', fg: '#7C3AED' };
}

function clock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * Date and time labels in the app language: dayLabel "Wed, 25 Nov", timeRange
 * "10:00 AM - 12:00 PM (2 hrs)" (AM/PM stays Latin in every language).
 */
export function useExamDates() {
  const f = useFormat();
  const { t } = useTranslation('exams');
  return {
    f,
    dayLabel: (d: Date) =>
      t('dayLabel', {
        weekday: f.weekdays[d.getDay()],
        day: d.getDate(),
        month: f.monthsShort[d.getMonth()],
      }),
    timeRange: (start: number, end: number) => {
      const mins = end - start;
      const hours = mins / 60;
      const length = Number.isInteger(hours)
        ? t('duration.hours', { count: hours })
        : t('duration.minutes', { count: mins });
      return `${clock(start)} - ${clock(end)} (${length})`;
    },
  };
}

export function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Back arrow, centred purple title, and an optional button on the right. */
export function ExamHeader({
  title,
  testID,
  right,
}: {
  title: string;
  testID: string;
  right?: ReactNode;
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
      <Text style={[styles.title, { color: colors.primary }]} accessibilityRole="header">
        {title}
      </Text>
      {right ?? <View style={styles.headerButton} />}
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
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F4',
  },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: fonts.semibold },
});
