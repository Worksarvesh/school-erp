import { CircleCheck } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Circle } from 'react-native-svg';
import { useTheme, type ThemeContextValue, StyleSheet, Text, scaled } from '@school-erp/ui';
import { mockAttendanceStats, type AttendancePeriod } from '@/mock/academic';
import { fonts } from '@/theme/fonts';

/** Attendance colours shared by the Academic and Attendance screens. */
export const ATTENDANCE_COLORS = {
  present: '#16A34A',
  presentBg: '#E7F6EE',
  absent: '#B91C1C',
  holiday: '#2F80ED',
} as const;

const PERIODS: readonly AttendancePeriod[] = ['daily', 'weekly', 'monthly'];

/** Message under the attendance ring (key in attendance.json). */
export function attendanceRemark(percentage: number) {
  if (percentage >= 90) return 'remark.good' as const;
  if (percentage >= 75) return 'remark.fair' as const;
  return 'remark.low' as const;
}

interface AttendanceSummaryProps {
  /** Shows the green "Good, Keep it up!" message under the ring (Academic screen). */
  showRemark?: boolean;
}

/** Daily / Weekly / Monthly tabs, the attendance ring and the Present / Absent / Holiday counts. */
export function AttendanceSummary({ showRemark = false }: AttendanceSummaryProps) {
  const { t } = useTranslation('attendance');
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;
  const [period, setPeriod] = useState<AttendancePeriod>('daily');
  const stats = mockAttendanceStats[period];
  const good = stats.percentage >= 75;

  return (
    <View>
      <View style={styles.segment} accessibilityRole="tablist">
        {PERIODS.map((p) => {
          const active = p === period;
          return (
            <Pressable
              key={p}
              testID={`period-${p}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setPeriod(p)}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {t(`period.${p}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.attendanceRow}>
        <AttendanceRing percentage={stats.percentage} trackColor={colors.surfaceSubtle} />
        <View style={styles.attendanceInfo}>
          <Text style={styles.overallTitle}>{t('insights.overall')}</Text>
          <View style={styles.legendRow}>
            <Legend
              color={ATTENDANCE_COLORS.present}
              value={stats.present}
              label={t('status.present')}
              styles={styles}
            />
            <Legend
              color={ATTENDANCE_COLORS.absent}
              value={stats.absent}
              label={t('status.absent')}
              styles={styles}
            />
            <Legend
              color={ATTENDANCE_COLORS.holiday}
              value={stats.holiday}
              label={t('status.holiday')}
              styles={styles}
            />
          </View>
        </View>
      </View>

      {showRemark ? (
        <View style={[styles.remark, !good && styles.remarkWarn]}>
          <CircleCheck
            size={scaled(16)}
            color={good ? ATTENDANCE_COLORS.present : colors.warning}
          />
          <Text style={[styles.remarkText, !good && { color: colors.warning }]}>
            {t(attendanceRemark(stats.percentage))}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function AttendanceRing({
  percentage,
  trackColor,
  size = 104,
}: {
  percentage: number;
  trackColor: string;
  size?: number;
}) {
  const { t } = useTranslation('attendance');
  const stroke = 13;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const filled = (Math.min(Math.max(percentage, 0), 100) / 100) * circumference;
  const green = ATTENDANCE_COLORS.present;

  return (
    <View
      style={{
        width: scaled(size),
        height: scaled(size),
        alignItems: 'center',
        justifyContent: 'center',
      }}
      accessible
      accessibilityLabel={`${percentage} percent present`}
    >
      <Svg
        width={scaled(size)}
        height={scaled(size)}
        viewBox={`0 0 ${size} ${size}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={green}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${filled} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text
        style={{
          color: green,
          fontSize: scaled(26),
          fontFamily: fonts.bold,
          lineHeight: scaled(30),
        }}
      >
        {percentage}
        <Text style={{ fontSize: scaled(18) }}>%</Text>
      </Text>
      <Text style={{ color: '#1F2937', fontSize: scaled(12), fontFamily: fonts.semibold }}>
        {t('status.present')}
      </Text>
    </View>
  );
}

function Legend({
  color,
  value,
  label,
  styles,
}: {
  color: string;
  value: number;
  label: string;
  styles: ReturnType<typeof makeStyles>;
}) {
  return (
    <View style={styles.legend}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <View>
        <Text style={styles.legendValue}>{value}</Text>
        <Text style={styles.legendLabel}>{label}</Text>
      </View>
    </View>
  );
}

function makeStyles({ colors, spacing, radii }: ThemeContextValue) {
  return StyleSheet.create({
    segment: {
      marginTop: spacing.sm,
      flexDirection: 'row',
      backgroundColor: colors.surfaceSubtle,
      borderRadius: radii.lg,
      padding: 4,
    },
    segmentItem: {
      flex: 1,
      minHeight: 36,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentItemActive: {
      backgroundColor: colors.surface,
      shadowColor: '#000000',
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
    },
    segmentText: { color: colors.textSecondary, fontSize: 14, fontFamily: fonts.medium },
    segmentTextActive: { color: colors.primary, fontFamily: fonts.semibold },
    attendanceRow: {
      marginTop: spacing.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.base,
    },
    attendanceInfo: { flex: 1, gap: spacing.sm },
    overallTitle: { color: colors.text, fontSize: 15, fontFamily: fonts.medium },
    legendRow: { flexDirection: 'row', gap: spacing.md },
    legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 7, height: 7, borderRadius: radii.full, marginTop: 6 },
    legendValue: { color: colors.text, fontSize: 14, fontFamily: fonts.semibold },
    legendLabel: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.medium },
    remark: {
      marginTop: spacing.lg,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: ATTENDANCE_COLORS.presentBg,
      borderRadius: radii.md,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.sm,
      minWidth: '80%',
      justifyContent: 'center',
    },
    remarkWarn: { backgroundColor: colors.warningBg },
    remarkText: { color: ATTENDANCE_COLORS.present, fontSize: 14, fontFamily: fonts.semibold },
  });
}
