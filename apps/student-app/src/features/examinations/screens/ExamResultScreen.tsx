import {
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Download,
  FlaskConical,
  Globe,
  Monitor,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Screen, StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { classParts, useAccount } from '@/api/account';
import { isLive } from '@/core/api/live';
import { StudentData } from '@/core/api/student-data';
import { mockExamResults, type ExamResultKind, type MockExamResult } from '@/mock/exams';
import { mockStudent } from '@/mock/student';
import { fonts } from '@/theme/fonts';
import { homeImages } from '@/theme/images';
import { ExamHeader } from '../components/ExamKit';
import { downloadResultPdf, resultHtml, type ResultStudent } from '../resultPdf';

const PURPLE = '#6D28D9';
const HEADER_PURPLE = '#7C3AED';

/** Icon per subject in the marks table; other subjects use a book icon. */
const SUBJECT_ICONS: Record<string, LucideIcon> = {
  Mathematics: Calculator,
  Science: FlaskConical,
  Computer: Monitor,
  English: BookOpen,
  'Social Science': Globe,
};
/** Every subject icon uses the same purple tint. */
const SUBJECT_ICON_BG = '#EDE9FE';
const SUBJECT_ICON_FG = '#7C3AED';

const TABS: readonly ExamResultKind[] = ['unit_test', 'mid_term', 'end_sem'];

/** Dropdown entry for an exam that is not in the list; the student types its name. */
const OTHER = 'other';

/** Grade pill colours: A+ green, A blue, anything else amber. */
function gradeColors(grade: string): { bg: string; fg: string } {
  if (grade === 'A+') return { bg: '#DCFCE7', fg: '#15803D' };
  if (grade === 'A') return { bg: '#DBEAFE', fg: '#1D4ED8' };
  return { bg: '#FEF3C7', fg: '#B45309' };
}

export function resultTotals(result: MockExamResult): {
  max: number;
  obtained: number;
  percent: number;
} {
  const max = result.subjects.reduce((s, x) => s + x.maxMarks, 0);
  const obtained = result.subjects.reduce((s, x) => s + x.obtained, 0);
  return { max, obtained, percent: max ? Math.round((obtained / max) * 100) : 0 };
}

/**
 * Exam result, built to the approved design, with Unit Test / Mid Term / End Sem tabs. Each tab
 * shows the same layout: exam summary card, overall result (score ring, pass status, grade) and
 * the subject-wise marks table. The exam dropdown picks another published result of that tab. MOCK data only.
 */
export function ExamResultScreen() {
  const { t } = useTranslation('exams');
  const [tab, setTab] = useState<ExamResultKind>('unit_test');
  const [resultId, setResultId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const { student: card } = useAccount();
  const own = classParts(card);
  const student: ResultStudent = isLive
    ? {
        fullName: card?.fullName ?? '',
        rollNumber: own.rollNumber ?? '-',
        className: own.className,
        section: own.section,
        schoolName: card?.school?.name ?? '',
      }
    : mockStudent;
  // Live: only the exams the school has published, once loaded.
  const [results, setResults] = useState<readonly MockExamResult[]>(isLive ? [] : mockExamResults);
  useEffect(() => {
    if (isLive && card) {
      void StudentData.results(own.academicYear).then(setResults, () => undefined);
    }
  }, [card, own.academicYear]);
  const tabResults = results.filter((r) => r.kind === tab);
  const result = tabResults.find((r) => r.id === resultId) ?? tabResults[0];
  const totals = useMemo(() => (result ? resultTotals(result) : null), [result]);

  const tabs = (
    <View style={styles.segment} accessibilityRole="tablist">
      {TABS.map((k) => {
        const active = k === tab;
        return (
          <Pressable
            key={k}
            testID={`exam-result-tab-${k}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              setTab(k);
              setResultId(null);
              setDownloadError(false);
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
  );

  // Only the Unit Test tab offers "Other".
  const canOther = tab === 'unit_test';
  const isOther = canOther && resultId === OTHER;
  const dropdownLabel = isOther ? customName.trim() || t('result.other') : (result?.title ?? '');

  const picker = (
    <>
      <Pressable
        testID="exam-result-dropdown"
        accessibilityRole="button"
        accessibilityLabel={t('result.chooseA11y', { title: dropdownLabel })}
        accessibilityState={{ expanded: pickerOpen }}
        onPress={() => setPickerOpen((v) => !v)}
        style={({ pressed }) => [styles.dropdown, pressed && styles.pressedBtn]}
      >
        <Text style={styles.dropdownText} numberOfLines={1}>
          {dropdownLabel}
        </Text>
        {pickerOpen ? (
          <ChevronUp size={scaled(18)} color={PURPLE} />
        ) : (
          <ChevronDown size={scaled(18)} color={PURPLE} />
        )}
      </Pressable>
      {pickerOpen ? (
        <View style={styles.options}>
          {tabResults.map((r, i) => {
            const active = !isOther && r.id === result?.id;
            return (
              <Pressable
                key={r.id}
                testID={`exam-result-option-${r.id}`}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setResultId(r.id);
                  setPickerOpen(false);
                }}
                style={[
                  styles.option,
                  (canOther || i < tabResults.length - 1) && styles.optionDivider,
                ]}
              >
                <Text style={[styles.optionText, active && styles.optionTextActive]}>
                  {r.title}
                </Text>
                {active ? <Check size={scaled(18)} color={PURPLE} /> : null}
              </Pressable>
            );
          })}
          {canOther ? (
            <Pressable
              testID="exam-result-option-other"
              accessibilityRole="button"
              accessibilityState={{ selected: isOther }}
              onPress={() => {
                setResultId(OTHER);
                setPickerOpen(false);
              }}
              style={styles.option}
            >
              <Text style={[styles.optionText, isOther && styles.optionTextActive]}>
                {t('result.other')}
              </Text>
              {isOther ? <Check size={scaled(18)} color={PURPLE} /> : null}
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {isOther ? (
        <TextInput
          testID="exam-result-other-input"
          accessibilityLabel={t('result.examName')}
          value={customName}
          onChangeText={setCustomName}
          placeholder={t('result.typeExam')}
          placeholderTextColor="#9CA3AF"
          style={styles.otherInput}
        />
      ) : null}
    </>
  );

  if (isOther) {
    return (
      <Screen>
        <ExamHeader title={t('result.title')} testID="exam-result" />
        {tabs}
        {picker}
        <StateView
          state="empty"
          title={t('result.noneFound')}
          description={
            customName.trim()
              ? t('result.noneFor', { name: customName.trim() })
              : t('result.typeToFind')
          }
        />
      </Screen>
    );
  }

  if (!result || !totals) {
    return (
      <Screen>
        <ExamHeader title={t('result.title')} testID="exam-result" />
        {tabs}
        <StateView state="empty" title={t('result.empty')} />
      </Screen>
    );
  }

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <ExamHeader title={t('result.title')} testID="exam-result" />
      {tabs}
      {picker}

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.artBox}>
            <Image source={homeImages.books} style={styles.books} resizeMode="contain" />
            <Image source={homeImages.gradcap} style={styles.cap} resizeMode="contain" />
          </View>
          <View style={styles.summaryText}>
            <Text style={styles.examTitle}>{result.title}</Text>
            <Text style={styles.studentName} testID="exam-result-student">
              {student.fullName}
            </Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <InfoItem label={t('result.rollNo')} value={String(student.rollNumber)} />
          <View style={styles.infoDivider} />
          <InfoItem label={t('result.class')} value={`${student.className} - ${student.section}`} />
          <View style={styles.infoDivider} />
          <InfoItem label={t('result.year')} value={result.academicYear} />
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>{t('result.overall')}</Text>
        </View>
        <View style={styles.overallBody}>
          <ScoreRing percent={totals.percent} />
          <View style={styles.statusCol}>
            <View style={[styles.statusPill, !result.passed && styles.statusPillFail]}>
              <CircleCheck
                size={scaled(16)}
                color="#FFFFFF"
                fill={result.passed ? '#16A34A' : '#DC2626'}
              />
              <Text style={[styles.statusText, !result.passed && styles.statusTextFail]}>
                {result.passed ? t('result.pass') : t('result.fail')}
              </Text>
            </View>
            <Text style={styles.remark}>{result.remark}</Text>
          </View>
          <View style={styles.gradeBox}>
            <Text style={styles.gradeLabel}>{t('result.grade')}</Text>
            <Text style={styles.gradeValue}>{result.overallGrade}</Text>
          </View>
        </View>
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelTitle}>{t('result.subjectWise')}</Text>
          <View style={styles.headerPill}>
            <Text style={styles.headerPillText}>
              {t('result.subjectCount', { n: result.subjects.length })}
            </Text>
          </View>
        </View>
        <View style={[styles.tableRow, styles.tableHead]}>
          <Text style={[styles.th, styles.subjectCol]}>{t('result.th.subject')}</Text>
          <Text style={[styles.th, styles.numCol]}>{t('result.th.maxMarks')}</Text>
          <Text style={[styles.th, styles.numCol]}>{t('result.th.obtained')}</Text>
          <Text style={[styles.th, styles.gradeCol]}>{t('result.grade')}</Text>
        </View>
        {result.subjects.map((s) => {
          const Icon = SUBJECT_ICONS[s.subject] ?? BookOpen;
          const grade = gradeColors(s.grade);
          return (
            <View key={s.subject} style={styles.tableRow}>
              <View style={[styles.subjectCol, styles.subjectCell]}>
                <View style={styles.subjectIcon}>
                  <Icon size={scaled(11)} color={SUBJECT_ICON_FG} />
                </View>
                <Text style={styles.subjectName} numberOfLines={2}>
                  {s.subject}
                </Text>
              </View>
              <Text style={[styles.td, styles.numCol]}>{s.maxMarks}</Text>
              <Text style={[styles.td, styles.tdBold, styles.numCol]}>{s.obtained}</Text>
              <View style={styles.gradeCol}>
                <View style={[styles.gradePill, { backgroundColor: grade.bg }]}>
                  <Text style={[styles.gradePillText, { color: grade.fg }]}>{s.grade}</Text>
                </View>
              </View>
            </View>
          );
        })}
        <View style={[styles.tableRow, styles.totalRow]}>
          <Text style={[styles.totalLabel, styles.subjectCol]}>{t('result.total')}</Text>
          <Text style={[styles.td, styles.numCol]}>{totals.max}</Text>
          <Text style={[styles.td, styles.tdBold, styles.numCol]}>{totals.obtained}</Text>
          <View style={styles.gradeCol}>
            <View style={styles.percentPill}>
              <Text style={styles.percentPillText}>{totals.percent}%</Text>
            </View>
          </View>
        </View>
      </View>

      <Pressable
        testID="exam-result-download"
        accessibilityRole="button"
        accessibilityLabel={t('result.downloadA11y')}
        accessibilityState={{ disabled: downloading, busy: downloading }}
        disabled={downloading}
        onPress={async () => {
          setDownloading(true);
          setDownloadError(false);
          try {
            await downloadResultPdf(
              resultHtml(result, totals, t, student),
              t('result.pdf.title', { title: result.title }),
            );
          } catch (e) {
            // The screen shows a general message; the real reason goes to the developer log.
            if (__DEV__) console.warn('Result PDF failed:', e);
            setDownloadError(true);
          } finally {
            setDownloading(false);
          }
        }}
        style={({ pressed }) => [styles.download, (pressed || downloading) && styles.pressedBtn]}
      >
        <Download size={scaled(18)} color="#FFFFFF" />
        <Text style={styles.downloadText}>
          {downloading ? t('result.preparing') : t('result.download')}
        </Text>
      </Pressable>
      {downloadError ? <Text style={styles.downloadError}>{t('result.downloadError')}</Text> : null}
    </Screen>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoItem}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const RING_SIZE = 66;
const RING_STROKE = 7;

function ScoreRing({ percent }: { percent: number }) {
  const r = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  const { t } = useTranslation('exams');
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View
      style={styles.ringWrap}
      accessible
      accessibilityLabel={t('result.scoreA11y', { percent: clamped })}
      testID="exam-result-score"
    >
      <View style={styles.ring}>
        <Svg
          width={scaled(RING_SIZE)}
          height={scaled(RING_SIZE)}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        >
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={r}
            stroke="#EDE9FE"
            strokeWidth={RING_STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={r}
            stroke={PURPLE}
            strokeWidth={RING_STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - clamped / 100)}
            transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={styles.ringValue}>{clamped}%</Text>
        </View>
      </View>
      <Text style={styles.ringLabel}>{t('result.totalScore')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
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
    minHeight: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentItemActive: { backgroundColor: PURPLE },
  segmentText: { color: '#4B5563', fontSize: 12, fontFamily: fonts.medium },
  segmentTextActive: { color: '#FFFFFF', fontFamily: fonts.semibold },
  dropdown: {
    marginHorizontal: 12,
    marginTop: 12,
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
  summaryCard: {
    marginHorizontal: 12,
    marginTop: 12,
    padding: 10,
    borderRadius: 16,
    backgroundColor: '#F7F3FF',
    borderWidth: 1,
    borderColor: '#EDE7FB',
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  artBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#E9E1FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  books: { width: 34, height: 34 },
  cap: { position: 'absolute', top: 2, right: 3, width: 19, height: 19 },
  summaryText: { flex: 1 },
  examTitle: { color: '#111827', fontSize: 16, fontFamily: fonts.bold },
  studentName: { color: '#374151', fontSize: 12.5, fontFamily: fonts.semibold, marginTop: 1 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  infoItem: { flex: 1, alignItems: 'center' },
  infoDivider: { width: 1, height: 24, backgroundColor: '#EEE8FA' },
  infoLabel: { color: '#9CA3AF', fontSize: 9, fontFamily: fonts.regular },
  infoValue: { color: '#111827', fontSize: 11, fontFamily: fonts.semibold },
  panel: {
    marginHorizontal: 12,
    marginTop: 14,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEE8FA',
    overflow: 'hidden',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: HEADER_PURPLE,
  },
  panelTitle: { color: '#FFFFFF', fontSize: 13, fontFamily: fonts.bold },
  headerPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  headerPillText: { color: '#FFFFFF', fontSize: 9, fontFamily: fonts.medium },
  overallBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 8,
  },
  ring: { width: RING_SIZE, height: RING_SIZE },
  ringCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrap: { alignItems: 'center', gap: 4 },
  download: {
    marginHorizontal: 12,
    marginTop: 16,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: PURPLE,
  },
  pressedBtn: { opacity: 0.8 },
  downloadText: { color: '#FFFFFF', fontSize: 15, fontFamily: fonts.bold },
  downloadError: {
    marginTop: 6,
    textAlign: 'center',
    color: '#B91C1C',
    fontSize: 12,
    fontFamily: fonts.medium,
  },
  ringValue: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  ringLabel: { color: '#6B7280', fontSize: 9, fontFamily: fonts.semibold, letterSpacing: 0.4 },
  statusCol: { alignItems: 'center', gap: 6 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#DCFCE7',
  },
  statusPillFail: { backgroundColor: '#FEE2E2' },
  statusText: { color: '#15803D', fontSize: 14, fontFamily: fonts.bold },
  statusTextFail: { color: '#B91C1C' },
  remark: { color: '#111827', fontSize: 11, fontFamily: fonts.semibold },
  gradeBox: {
    width: 68,
    height: 62,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4DAFB',
    backgroundColor: '#F7F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeLabel: { color: '#6B7280', fontSize: 8, fontFamily: fonts.semibold, letterSpacing: 0.5 },
  gradeValue: { color: '#3B0F8C', fontSize: 22, fontFamily: fonts.bold },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableHead: { minHeight: 36, backgroundColor: '#FFFFFF' },
  th: { color: '#374151', fontSize: 8.5, fontFamily: fonts.bold, textAlign: 'center' },
  subjectCol: { flex: 2.3, textAlign: 'left' },
  numCol: { flex: 1.1, textAlign: 'center' },
  gradeCol: { flex: 1, alignItems: 'center' },
  subjectCell: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectIcon: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: SUBJECT_ICON_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectName: { flexShrink: 1, color: '#111827', fontSize: 11, fontFamily: fonts.medium },
  td: { color: '#374151', fontSize: 11, fontFamily: fonts.regular },
  tdBold: { color: '#111827', fontFamily: fonts.bold },
  gradePill: { minWidth: 26, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  gradePillText: { fontSize: 9, fontFamily: fonts.bold, textAlign: 'center' },
  totalRow: { backgroundColor: '#F5F3FF', borderBottomWidth: 0 },
  totalLabel: { color: '#111827', fontSize: 10, fontFamily: fonts.semibold },
  percentPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#4C1D95',
  },
  percentPillText: { color: '#FFFFFF', fontSize: 9, fontFamily: fonts.bold },
  options: {
    marginHorizontal: 12,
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
    marginHorizontal: 12,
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
});
