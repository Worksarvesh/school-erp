import { Check, ChevronDown, ChevronUp, Clock, FileText } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';
import { Screen, StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { isLive } from '@/core/api/live';
import {
  MOCK_EXAM_GROUPS,
  mockExamTimetable,
  type ExamResultKind,
  type MockExamSlot,
} from '@/mock/exams';
import { fonts } from '@/theme/fonts';
import {
  CalendarToggle,
  ExamMonthGrid,
  MonthSwitcher,
  NextPaperCard,
  useExamCalendar,
} from '../components/ExamCalendar';
import { ExamHeader, useExamDates } from '../components/ExamKit';

/** One colour for every paper pill. */
const EXAM_COLOR = { bg: '#EDE9FE', fg: '#5016A8' };
const PURPLE = '#6D28D9';

const TABS: readonly ExamResultKind[] = ['unit_test', 'mid_term', 'end_sem'];

/** Dropdown entry for an exam that is not in the list; the student types its name. */
const OTHER = 'other';

/**
 * Exam timetable: Unit Test / Mid Term / End Sem tabs like the Result screen. Unit Test has a
 * dropdown to pick Unit Test 1 to 4, or Other to type an exam name. Each timetable has the month
 * switcher and one card per paper, and opens on the month of the next paper.
 * MOCK data only.
 */
export function ExamTimetableScreen() {
  const { t } = useTranslation('exams');
  const today = useMemo(() => new Date(), []);
  const all = useMemo(
    // Live: exam dates are not on the API yet, so nothing invented is shown.
    () =>
      (isLive ? [] : mockExamTimetable(today)).sort((a, b) => a.date.getTime() - b.date.getTime()),
    [today],
  );
  const [tab, setTab] = useState<ExamResultKind>('unit_test');
  const [pickedUnit, setPickedUnit] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [open, setOpen] = useState(false);
  const [calendarView, setCalendarView] = useState(false);

  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const unitGroups = MOCK_EXAM_GROUPS.filter((g) => g.type === 'unit_test');
  /** The Unit Test that is next (first with a paper from today on), until one is picked. */
  const nextUnit =
    unitGroups.find((g) => all.some((e) => e.group === g.id && e.date.getTime() >= todayStart)) ??
    unitGroups[0];
  const unit = unitGroups.find((g) => g.id === pickedUnit) ?? nextUnit;
  const isOther = tab === 'unit_test' && pickedUnit === OTHER;
  const group = isOther
    ? undefined
    : tab === 'unit_test'
      ? unit
      : (MOCK_EXAM_GROUPS.find((g) => g.type === tab) ?? unitGroups[0]);
  const exams = all.filter((e) => e.group === group?.id);
  const dropdownLabel = isOther ? customName.trim() || t('result.other') : (unit?.title ?? '');

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <ExamHeader
        title={t('timetable.title')}
        testID="exam-timetable"
        right={
          <CalendarToggle
            on={calendarView}
            onToggle={() => setCalendarView((v) => !v)}
            testID="exam-timetable-view"
          />
        }
      />

      <View style={styles.segment} accessibilityRole="tablist">
        {TABS.map((k) => {
          const active = k === tab;
          return (
            <Pressable
              key={k}
              testID={`exam-timetable-tab-${k}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setTab(k);
                setOpen(false);
              }}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {t(`result.tabs.${k}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'unit_test' && unit ? (
        <View style={styles.dropdownWrap}>
          <Pressable
            testID="exam-timetable-dropdown"
            accessibilityRole="button"
            accessibilityLabel={t('result.chooseA11y', { title: dropdownLabel })}
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((v) => !v)}
            style={styles.dropdown}
          >
            <Text style={styles.dropdownText} numberOfLines={1}>
              {dropdownLabel}
            </Text>
            {open ? (
              <ChevronUp size={scaled(18)} color={PURPLE} />
            ) : (
              <ChevronDown size={scaled(18)} color={PURPLE} />
            )}
          </Pressable>
          {open ? (
            <View style={styles.options}>
              {unitGroups.map((g) => {
                const active = !isOther && g.id === unit.id;
                return (
                  <Pressable
                    key={g.id}
                    testID={`exam-timetable-option-${g.id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      setPickedUnit(g.id);
                      setOpen(false);
                    }}
                    style={[styles.option, styles.optionDivider]}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {g.title}
                    </Text>
                    {active ? <Check size={scaled(18)} color={PURPLE} /> : null}
                  </Pressable>
                );
              })}
              <Pressable
                testID="exam-timetable-option-other"
                accessibilityRole="button"
                accessibilityState={{ selected: isOther }}
                onPress={() => {
                  setPickedUnit(OTHER);
                  setOpen(false);
                }}
                style={styles.option}
              >
                <Text style={[styles.optionText, isOther && styles.optionTextActive]}>
                  {t('result.other')}
                </Text>
                {isOther ? <Check size={scaled(18)} color={PURPLE} /> : null}
              </Pressable>
            </View>
          ) : null}
          {isOther ? (
            <TextInput
              testID="exam-timetable-other-input"
              accessibilityLabel={t('result.examName')}
              value={customName}
              onChangeText={setCustomName}
              placeholder={t('result.typeExam')}
              placeholderTextColor="#9CA3AF"
              style={styles.otherInput}
            />
          ) : null}
        </View>
      ) : null}

      {isOther ? (
        <StateView
          state="empty"
          title={t('timetable.noneFound')}
          description={
            customName.trim()
              ? t('timetable.noneFor', { name: customName.trim() })
              : t('timetable.typeToFind')
          }
        />
      ) : (
        /* Keyed so the month and the picked day start fresh for each exam. */
        <TimetableBody key={group?.id} exams={exams} today={today} calendarView={calendarView} />
      )}
    </Screen>
  );
}

function TimetableBody({
  exams,
  today,
  calendarView,
}: {
  exams: MockExamSlot[];
  today: Date;
  calendarView: boolean;
}) {
  const { t } = useTranslation('exams');
  const { dayLabel } = useExamDates();
  const cal = useExamCalendar(exams, today);
  return (
    <>
      {calendarView && cal.next ? (
        <NextPaperCard
          title={`${cal.next.subject} · ${cal.next.kind}`}
          paper={cal.next}
          today={today}
        />
      ) : null}

      <MonthSwitcher
        month={cal.month}
        canPrev={cal.canPrev}
        canNext={cal.canNext}
        onChange={cal.setMonth}
        testID="exam-timetable"
      />

      {calendarView ? (
        <>
          <ExamMonthGrid
            month={cal.month}
            today={today}
            items={cal.inMonth}
            selected={cal.selected}
            onSelect={cal.setPicked}
            label={t('timetable.gridLabel')}
          />

          <Text style={styles.selectedTitle}>
            {cal.selected ? dayLabel(cal.selected) : t('timetable.noneThisMonth')}
          </Text>
          <View style={styles.list}>
            {cal.selected && cal.selectedItems.length === 0 ? (
              <Text style={styles.noExam}>{t('timetable.noneThisDay')}</Text>
            ) : (
              cal.selectedItems.map((exam) => (
                <ExamCard key={exam.id} exam={exam} pill={EXAM_COLOR} />
              ))
            )}
          </View>
        </>
      ) : cal.inMonth.length === 0 ? (
        <StateView state="empty" title={t('timetable.noneThisMonth')} />
      ) : (
        <View style={styles.list}>
          {cal.inMonth.map((exam) => (
            <ExamCard key={exam.id} exam={exam} pill={EXAM_COLOR} />
          ))}
        </View>
      )}
    </>
  );
}

function ExamCard({ exam, pill }: { exam: MockExamSlot; pill: { bg: string; fg: string } }) {
  const { t } = useTranslation('exams');
  const { f, timeRange } = useExamDates();
  return (
    <View
      testID={`exam-${exam.id}`}
      accessibilityLabel={t('timetable.cardA11y', {
        subject: exam.subject,
        kind: exam.kind,
        day: exam.date.getDate(),
        month: f.monthsShort[exam.date.getMonth()],
      })}
      style={styles.card}
    >
      <View style={styles.dateCol}>
        <Text style={styles.dateDay}>{exam.date.getDate()}</Text>
        <Text style={styles.dateMonth}>{f.monthsShort[exam.date.getMonth()]}</Text>
        <Text style={styles.dateWeekday}>{f.weekdays[exam.date.getDay()]}</Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.subject} numberOfLines={1}>
            {exam.subject}
          </Text>
          <View style={[styles.pill, { backgroundColor: pill.bg }]}>
            <Text style={[styles.pillText, { color: pill.fg }]}>{exam.kind}</Text>
          </View>
        </View>
        <View style={styles.metaRow}>
          <Clock size={scaled(12)} color="#6B7280" />
          <Text style={styles.meta}>{timeRange(exam.start, exam.end)}</Text>
        </View>
        <View style={styles.metaRow}>
          <FileText size={scaled(12)} color="#6B7280" />
          <Text style={styles.meta}>{t('timetable.marks', { marks: exam.maxMarks })}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  segment: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginTop: 12,
    padding: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  segmentItem: {
    flex: 1,
    minHeight: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentItemActive: { backgroundColor: PURPLE },
  segmentText: { color: '#4B5563', fontSize: 13, fontFamily: fonts.medium },
  segmentTextActive: { color: '#FFFFFF', fontFamily: fonts.semibold },
  dropdownWrap: { marginHorizontal: 12, marginTop: 12 },
  dropdown: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4DAFB',
    backgroundColor: '#FFFFFF',
  },
  dropdownText: { flex: 1, color: '#111827', fontSize: 14, fontFamily: fonts.semibold },
  options: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4DAFB',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  otherInput: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4DAFB',
    backgroundColor: '#FFFFFF',
    color: '#111827',
    fontSize: 14,
    fontFamily: fonts.medium,
    ...({ outlineStyle: 'none', outlineWidth: 0 } as object),
  },
  optionDivider: { borderBottomWidth: 1, borderBottomColor: '#F1F1F4' },
  optionText: { color: '#111827', fontSize: 14, fontFamily: fonts.medium },
  optionTextActive: { color: PURPLE, fontFamily: fonts.semibold },
  selectedTitle: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    color: '#111827',
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  noExam: { color: '#6B7280', fontSize: 12, fontFamily: fonts.regular },
  list: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F1F4',
    shadowColor: '#1F2937',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  dateCol: { width: 40, alignItems: 'center' },
  dateDay: { color: '#111827', fontSize: 20, lineHeight: 24, fontFamily: fonts.semibold },
  dateMonth: { color: '#111827', fontSize: 11, fontFamily: fonts.bold },
  dateWeekday: { color: '#9CA3AF', fontSize: 10, fontFamily: fonts.regular, marginTop: 2 },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: '#EEF0F3', marginHorizontal: 12 },
  body: { flex: 1, gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subject: { flexShrink: 1, color: '#111827', fontSize: 14, fontFamily: fonts.semibold },
  pill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 9, fontFamily: fonts.semibold },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { color: '#6B7280', fontSize: 11, fontFamily: fonts.regular },
});
