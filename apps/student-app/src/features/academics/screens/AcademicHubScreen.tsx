import { useRouter } from 'expo-router';
import { ArrowLeft, CalendarDays } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Screen, useTheme, type ThemeContextValue, StyleSheet, Text, scaled } from '@school-erp/ui';
import {
  ATTENDANCE_COLORS,
  AttendanceSummary,
} from '@/features/attendance/components/AttendanceSummary';
import { isLive } from '@/core/api/live';
import { StudentData } from '@/core/api/student-data';
import { mockHomeworkDue, type MockHomeworkDue } from '@/mock/academic';
import { useFormat } from '@/i18n';
import { fonts } from '@/theme/fonts';
import { MyAvatar } from '@/components/DefaultAvatar';

const DUE_RED = '#C81E1E';

/** "Due today, 11:59 PM" / "Due tomorrow, 5:00 PM" / "Due 24 Nov, 5:00 PM". */
export function formatDue(
  dueAt: Date,
  t: TFunction<'academic'>,
  monthsShort: readonly string[],
  now: Date = new Date(),
): string {
  const hours = dueAt.getHours();
  const minutes = String(dueAt.getMinutes()).padStart(2, '0');
  const time = `${hours % 12 === 0 ? 12 : hours % 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(dueAt) - startOfDay(now)) / 86_400_000);
  if (days === 0) return t('due.today', { time });
  if (days === 1) return t('due.tomorrow', { time });
  return t('due.on', { day: dueAt.getDate(), month: monthsShort[dueAt.getMonth()], time });
}

/**
 * Academic tab, built to the approved Academic design: centered title with menu and photo,
 * Homework Due card, attendance with Daily / Weekly / Monthly tabs and a progress ring.
 * MOCK data only.
 */
export function AcademicHubScreen() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;
  const { t } = useTranslation('academic');
  const { t: tc } = useTranslation('common');
  const f = useFormat();

  // Live: the student's pending homework, soonest first; sample mode: the design's two items.
  const sample = useMemo(() => mockHomeworkDue(), []);
  const [live, setLive] = useState<MockHomeworkDue[]>([]);
  useEffect(() => {
    if (!isLive) return;
    StudentData.homework().then(
      (list) =>
        setLive(
          list
            .filter((h) => h.status === 'pending')
            .map((h) => ({ id: h.id, title: h.title, dueAt: new Date(h.dueDate) }))
            .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
            .slice(0, 3),
        ),
      () => undefined,
    );
  }, []);
  const homework = isLive ? live : sample;

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable
          testID="academic-back"
          accessibilityRole="button"
          accessibilityLabel={t('backHome')}
          onPress={() => router.navigate('/')}
          style={styles.headerButton}
        >
          <ArrowLeft size={scaled(22)} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          {t('title')}
        </Text>
        <Pressable
          testID="academic-profile"
          accessibilityRole="button"
          accessibilityLabel={tc('tabs.profile')}
          onPress={() => router.push('/profile')}
          style={styles.headerButton}
        >
          <View style={styles.photo}>
            <MyAvatar size={38} />
          </View>
        </Pressable>
      </View>

      <Pressable
        testID="homework-due"
        accessibilityRole="button"
        accessibilityLabel={t('homeworkA11y', { count: homework.length })}
        onPress={() => router.push('/homework')}
        style={({ pressed }) => [styles.card, styles.homeworkCard, pressed && styles.pressed]}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t('homeworkDue')}</Text>
          <View style={styles.tasksPill}>
            <Text style={styles.tasksPillText}>{t('tasks', { count: homework.length })}</Text>
          </View>
        </View>
        {homework.map((hw: MockHomeworkDue) => (
          <View key={hw.id} style={styles.homeworkItem}>
            <Text style={styles.homeworkTitle} numberOfLines={1}>
              {hw.title}
            </Text>
            <Text style={styles.homeworkDue}>{formatDue(hw.dueAt, t, f.monthsShort)}</Text>
          </View>
        ))}
      </Pressable>

      <View style={[styles.rowBetween, styles.sectionHeader]}>
        <Text style={styles.sectionTitle}>{t('attendance')}</Text>
        <Pressable
          testID="attendance-calendar"
          accessibilityRole="button"
          accessibilityLabel={t('openCalendar')}
          onPress={() => router.push('/attendance')}
          style={styles.iconButton}
        >
          <CalendarDays size={scaled(22)} color={ATTENDANCE_COLORS.holiday} />
        </Pressable>
      </View>

      <AttendanceSummary showRemark />
    </Screen>
  );
}

function makeStyles({ colors, spacing, radii }: ThemeContextValue) {
  return StyleSheet.create({
    content: { paddingHorizontal: spacing.base, paddingBottom: spacing.xl },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
    },
    headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { color: colors.primary, fontSize: 24, fontFamily: fonts.semibold },
    photo: {
      width: 38,
      height: 38,
      borderRadius: radii.full,
      backgroundColor: '#E3EEF9',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    pressed: { opacity: 0.75 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    homeworkCard: { marginTop: spacing.sm, padding: spacing.base, gap: spacing.md },
    rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    cardTitle: { color: colors.text, fontSize: 20, fontFamily: fonts.semibold },
    tasksPill: {
      backgroundColor: '#FDE2E2',
      borderRadius: radii.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    tasksPillText: { color: DUE_RED, fontSize: 11, fontFamily: fonts.bold, letterSpacing: 1 },
    homeworkItem: { gap: 2 },
    homeworkTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.semibold },
    homeworkDue: { color: DUE_RED, fontSize: 13, fontFamily: fonts.medium },
    sectionHeader: { marginTop: spacing.lg },
    sectionTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.semibold },
    iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  });
}
