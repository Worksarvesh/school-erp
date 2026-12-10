import {
  BookMarked,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { fonts } from '@/theme/fonts';
import { useFormat } from '@/i18n';
import { sameDay } from '../submissions';

const PURPLE = '#5016A8';

/** Bottom sheet with a dimmed backdrop that closes it. */
export function BottomSheet({
  visible,
  onClose,
  title,
  testID,
  compact,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  testID: string;
  /** Small dropdown under the ☰ button (right-aligned) instead of the full-width card. */
  compact?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation('assignments');
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={t('sheet.closeA11y', { title })}
          onPress={onClose}
        />
        <View
          style={[styles.sheet, compact ? styles.sheetCompact : styles.sheetWide]}
          testID={testID}
        >
          <Text style={styles.sheetTitle}>{title}</Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

export type FilterKind = 'calendar' | 'subject' | 'chapter';

const MENU: readonly { key: FilterKind; icon: LucideIcon }[] = [
  { key: 'calendar', icon: CalendarDays },
  { key: 'subject', icon: BookOpen },
  { key: 'chapter', icon: BookMarked },
];

/** The filter button's menu: choose to filter by date (calendar), subject or chapter. */
export function FilterMenuSheet({
  visible,
  onClose,
  onPick,
  active,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (kind: FilterKind) => void;
  active?: FilterKind;
}) {
  const { t } = useTranslation('assignments');
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('sheet.filterBy')}
      testID="assignment-menu"
      compact
    >
      {MENU.map(({ key, icon: Icon }) => {
        const on = key === active;
        const label = t(`sheet.${key}`);
        const hint = t(`sheet.${key}Hint`);
        return (
          <Pressable
            key={key}
            testID={`assignment-menu-${key}`}
            accessibilityRole="button"
            accessibilityLabel={t('sheet.filterByA11y', { label })}
            onPress={() => onPick(key)}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, on && styles.menuIconActive]}>
              <Icon size={scaled(18)} color={on ? '#FFFFFF' : PURPLE} />
            </View>
            <View style={styles.menuText}>
              <Text style={[styles.optionText, on && styles.optionActive]}>{label}</Text>
              <Text style={styles.optionSub}>{hint}</Text>
            </View>
            <ChevronRight size={scaled(18)} color="#9CA3AF" />
          </Pressable>
        );
      })}
    </BottomSheet>
  );
}

/** A list of choices (subjects or chapters) with the current one ticked. */
export function OptionSheet({
  visible,
  onClose,
  title,
  testID,
  options,
  selected,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  testID: string;
  options: readonly { value: string; label: string; sub?: string }[];
  selected?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} testID={testID}>
      <ScrollView style={styles.optionList}>
        {options.map((o) => {
          const on = o.value === selected;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(o.value)}
              style={styles.option}
            >
              <View style={styles.menuText}>
                <Text style={[styles.optionText, on && styles.optionActive]}>{o.label}</Text>
                {o.sub ? <Text style={styles.optionSub}>{o.sub}</Text> : null}
              </View>
              {on ? <Check size={scaled(18)} color={PURPLE} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

/**
 * Month calendar to pick a due date. Days that have an assignment due carry a dot; the chosen day
 * is filled purple and today is outlined.
 */
export function CalendarSheet({
  visible,
  onClose,
  today,
  selected,
  markedDays,
  onSelect,
  onClear,
}: {
  visible: boolean;
  onClose: () => void;
  today: Date;
  selected?: Date;
  /** Days with at least one assignment due. */
  markedDays: readonly Date[];
  onSelect: (date: Date) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation(['assignments', 'attendance']);
  const f = useFormat();
  const start = selected ?? today;
  const [month, setMonth] = useState(() => new Date(start.getFullYear(), start.getMonth(), 1));

  const year = month.getFullYear();
  const m = month.getMonth();
  const firstWeekday = new Date(year, m, 1).getDay();
  const daysInMonth = new Date(year, m + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, m, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('sheet.selectDueDate')}
      testID="assignment-calendar-sheet"
    >
      <View style={styles.monthRow}>
        <Pressable
          testID="assignment-calendar-prev"
          accessibilityRole="button"
          accessibilityLabel={t('attendance:calendar.prevMonth')}
          onPress={() => setMonth(new Date(year, m - 1, 1))}
          style={styles.monthArrow}
        >
          <ChevronLeft size={scaled(18)} color="#111827" />
        </Pressable>
        <Text style={styles.monthText}>
          {f.months[m]} {year}
        </Text>
        <Pressable
          testID="assignment-calendar-next"
          accessibilityRole="button"
          accessibilityLabel={t('attendance:calendar.nextMonth')}
          onPress={() => setMonth(new Date(year, m + 1, 1))}
          style={styles.monthArrow}
        >
          <ChevronRight size={scaled(18)} color="#111827" />
        </Pressable>
      </View>

      <View style={styles.week}>
        {f.weekdaysNarrow.map((d, i) => (
          <Text key={`${d}-${i}`} style={styles.weekday}>
            {d}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (!day) return <View key={`e-${w}-${i}`} style={styles.dayCell} />;
            const isSelected = selected ? sameDay(day, selected) : false;
            const isToday = sameDay(day, today);
            const marked = markedDays.some((d) => sameDay(d, day));
            return (
              <Pressable
                key={day.getDate()}
                testID={`assignment-day-${day.getDate()}`}
                accessibilityRole="button"
                accessibilityLabel={
                  marked
                    ? t('sheet.dayDueA11y', { date: `${day.getDate()} ${f.months[m]}` })
                    : `${day.getDate()} ${f.months[m]}`
                }
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(day)}
                style={styles.dayCell}
              >
                <View
                  style={[
                    styles.dayCircle,
                    isToday && styles.dayToday,
                    isSelected && styles.daySelected,
                  ]}
                >
                  <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                    {day.getDate()}
                  </Text>
                </View>
                <View
                  style={[
                    styles.dot,
                    marked && (isSelected ? styles.dotOnSelected : styles.dotVisible),
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.calendarFooter}>
        <View style={styles.legend}>
          <View style={[styles.dot, styles.dotVisible]} />
          <Text style={styles.legendText}>{t('sheet.legend')}</Text>
        </View>
        <Pressable
          testID="assignment-calendar-clear"
          accessibilityRole="button"
          accessibilityLabel={t('sheet.showAll')}
          onPress={onClear}
          hitSlop={10}
        >
          <Text style={styles.clearText}>{t('sheet.showAll')}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15, 23, 42, 0.4)' },
  /** A card under the header (over the search and first cards), not a sheet from the bottom. */
  sheet: {
    position: 'absolute',
    top: 96,
    maxHeight: '70%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#E5E7EB',
    marginBottom: 10,
  },
  sheetWide: { left: 16, right: 16 },
  sheetCompact: { top: 64, right: 16, width: 300 },
  sheetTitle: { color: '#111827', fontSize: 16, fontFamily: fonts.bold, marginBottom: 6 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F4',
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1EBFD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconActive: { backgroundColor: PURPLE },
  menuText: { flex: 1 },
  optionList: { maxHeight: 360 },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F4',
  },
  optionText: { color: '#111827', fontSize: 15, fontFamily: fonts.medium },
  optionActive: { color: PURPLE, fontFamily: fonts.semibold },
  optionSub: { color: '#6B7280', fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  monthArrow: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: '#F4F5F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: { color: '#111827', fontSize: 15, fontFamily: fonts.semibold },
  week: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 11,
    fontFamily: fonts.semibold,
    paddingVertical: 6,
  },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 2, minHeight: 44 },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayToday: { borderWidth: 1.5, borderColor: PURPLE },
  daySelected: { backgroundColor: PURPLE, borderColor: PURPLE },
  dayText: { color: '#111827', fontSize: 13, fontFamily: fonts.medium },
  dayTextSelected: { color: '#FFFFFF', fontFamily: fonts.bold },
  dot: { width: 5, height: 5, borderRadius: 999, marginTop: 1, backgroundColor: 'transparent' },
  dotVisible: { backgroundColor: '#E8466D' },
  dotOnSelected: { backgroundColor: '#E8466D' },
  calendarFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F1F4',
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { color: '#6B7280', fontSize: 11, fontFamily: fonts.regular },
  clearText: { color: PURPLE, fontSize: 13, fontFamily: fonts.semibold },
});
