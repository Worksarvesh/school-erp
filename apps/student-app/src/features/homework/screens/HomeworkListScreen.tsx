import type { HomeworkDto } from '@school-erp/api-client';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  ChevronRight,
  FlaskConical,
  Globe,
  Laptop,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler, Platform, Pressable, View } from 'react-native';
import {
  Screen,
  StateView,
  useTheme,
  type ThemeContextValue,
  StyleSheet,
  Text,
  scaled,
} from '@school-erp/ui';
import { MockStudentServices } from '../../../core/mocks/mock-services';
import { fonts } from '@/theme/fonts';

type HomeworkView = 'all' | 'subject';

const VIEWS: readonly HomeworkView[] = ['subject', 'all'];

/** One calm accent for every subject (the app's violet) instead of a colour per subject. */
const ACCENT = '#4B18AA';
const ACCENT_BORDER = '#E4DBFB';

interface SubjectCard {
  /** Card title: a key of common:subjects. */
  name: 'mathematics' | 'science' | 'english' | 'socialScience' | 'computer' | 'generalKnowledge';
  icon: LucideIcon;
  /** Icon square colour and chevron colour. */
  color: string;
  border: string;
  /** Subject names in the homework data that belong to this card. */
  matches: readonly string[];
}

/** The Subject view: one card per subject, in design order. */
const SUBJECT_CARDS: readonly SubjectCard[] = [
  {
    name: 'mathematics',
    icon: Calculator,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['Mathematics', 'Geometry'],
  },
  {
    name: 'science',
    icon: FlaskConical,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['Science', 'Chemistry'],
  },
  {
    name: 'english',
    icon: BookOpen,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['English'],
  },
  {
    name: 'socialScience',
    icon: Globe,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['Social Science', 'Social Studies'],
  },
  {
    name: 'computer',
    icon: Laptop,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['Computer', 'Computer Science'],
  },
  {
    name: 'generalKnowledge',
    icon: Lightbulb,
    color: ACCENT,
    border: ACCENT_BORDER,
    matches: ['General Knowledge'],
  },
];

const STATUS_COLOR = { completed: '#16A34A', pending: '#E11D2E' } as const;

/** Groups homework by subject, keeping the order in which subjects first appear. */
export function groupBySubject(list: readonly HomeworkDto[]): [string, HomeworkDto[]][] {
  const groups = new Map<string, HomeworkDto[]>();
  for (const hw of list) {
    const group = groups.get(hw.subjectName);
    if (group) group.push(hw);
    else groups.set(hw.subjectName, [hw]);
  }
  return [...groups.entries()];
}

/**
 * Home Work list, built to the approved design: back arrow and centred title, All / Subject
 * switch, and one row per homework with a subject-coloured bar and a Complete / Incomplete
 * label. Rows open the homework detail. MOCK data only.
 */
export function HomeworkListScreen() {
  const { t } = useTranslation(['homework', 'common']);
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { colors } = theme;

  const [view, setView] = useState<HomeworkView>('subject');
  const [subject, setSubject] = useState<SubjectCard | null>(null);
  const [homework, setHomework] = useState<HomeworkDto[]>([]);
  const [loading, setLoading] = useState(true);

  // On focus, not just on mount: homework marked Done on the detail screen must show here.
  useFocusEffect(
    useCallback(() => {
      MockStudentServices.getHomeworkList()
        .then(setHomework)
        .finally(() => setLoading(false));
    }, []),
  );

  // Android back button: inside a subject it returns to the subject list, not the dashboard.
  useFocusEffect(
    useCallback(() => {
      if (!subject || Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        setSubject(null);
        return true;
      });
      return () => sub.remove();
    }, [subject]),
  );

  const back = () => {
    if (subject) setSubject(null);
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const renderRow = (hw: HomeworkDto) => {
    const status = { label: t(`status.${hw.status}`), color: STATUS_COLOR[hw.status] };
    return (
      <Pressable
        key={hw.id}
        testID={`homework-${hw.id}`}
        accessibilityRole="button"
        accessibilityLabel={t('rowA11y', {
          title: hw.title,
          subject: hw.subjectName,
          status: status.label,
        })}
        onPress={() => router.push({ pathname: '/homework/[id]', params: { id: hw.id } })}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.bar, { backgroundColor: ACCENT }]} />
        <View style={styles.rowText}>
          <Text style={styles.rowSubject} numberOfLines={1}>
            {hw.subjectName}
          </Text>
          <Text
            style={styles.rowTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {hw.title}
          </Text>
        </View>
        <Text style={[styles.status, { color: status.color }]}>{status.label}</Text>
        <ChevronRight size={scaled(18)} color={colors.textSecondary} />
      </Pressable>
    );
  };

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Pressable
          testID="homework-back"
          accessibilityRole="button"
          accessibilityLabel={t('common:actions.goBack')}
          onPress={back}
          style={styles.headerButton}
        >
          <ArrowLeft size={scaled(24)} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          {t('title')}
        </Text>
        <View style={styles.headerButton} />
      </View>

      <View style={styles.segment} accessibilityRole="tablist">
        {VIEWS.map((v) => {
          const active = v === view;
          return (
            <Pressable
              key={v}
              testID={`homework-view-${v}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                setView(v);
                setSubject(null);
              }}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {t(`view.${v}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <StateView state="loading" title={t('loading')} />
      ) : homework.length === 0 ? (
        <StateView state="empty" title={t('empty')} description={t('emptyBody')} />
      ) : view === 'all' ? (
        <View style={styles.list}>{homework.map(renderRow)}</View>
      ) : subject ? (
        <View>
          <Pressable
            testID="subject-back"
            accessibilityRole="button"
            accessibilityLabel={t('backToSubjects')}
            onPress={() => setSubject(null)}
            style={styles.subjectHead}
          >
            <Text style={[styles.subjectHeadText, { color: subject.color }]}>
              {tc(`subjects.${subject.name}`)}
            </Text>
          </Pressable>
          {homework.filter((hw) => subject.matches.includes(hw.subjectName)).length === 0 ? (
            <StateView
              state="empty"
              title={t('empty')}
              description={t('emptySubject', { subject: tc(`subjects.${subject.name}`) })}
            />
          ) : (
            <View style={styles.list}>
              {homework.filter((hw) => subject.matches.includes(hw.subjectName)).map(renderRow)}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.cards}>
          {SUBJECT_CARDS.map((c) => {
            const Icon = c.icon;
            const incomplete = homework.filter(
              (hw) => hw.status === 'pending' && c.matches.includes(hw.subjectName),
            ).length;
            return (
              <Pressable
                key={c.name}
                testID={`subject-${c.name}`}
                accessibilityRole="button"
                accessibilityLabel={tc(`subjects.${c.name}`)}
                onPress={() => setSubject(c)}
                style={({ pressed }) => [
                  styles.card,
                  { borderColor: c.border },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.cardIcon, { backgroundColor: c.color }]}>
                  <Icon size={scaled(24)} color="#FFFFFF" />
                </View>
                <Text style={styles.cardTitle}>{tc(`subjects.${c.name}`)}</Text>
                {incomplete > 0 ? (
                  <View
                    style={styles.incompleteBadge}
                    testID={`incomplete-${c.name}`}
                    accessibilityLabel={t('incompleteA11y', { count: incomplete })}
                  >
                    <Text style={styles.incompleteText}>{incomplete}</Text>
                  </View>
                ) : null}
                <ChevronRight size={scaled(22)} color={c.color} />
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

function makeStyles({ colors, spacing, radii }: ThemeContextValue) {
  return StyleSheet.create({
    content: { paddingBottom: spacing.xl },
    pressed: { backgroundColor: colors.surfaceSubtle },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: '#F1F1F4',
    },
    headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { color: colors.primary, fontSize: 20, fontFamily: fonts.semibold },
    segment: {
      marginTop: spacing.base,
      marginHorizontal: spacing.base,
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: '#C9D6F5',
      borderRadius: radii.md,
      padding: 2,
      backgroundColor: colors.surface,
    },
    segmentItem: {
      flex: 1,
      minHeight: 30,
      borderRadius: radii.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    segmentItemActive: { backgroundColor: colors.primary },
    segmentText: { color: colors.text, fontSize: 12, fontFamily: fonts.medium },
    segmentTextActive: { color: colors.primaryForeground },
    list: { marginTop: spacing.base, paddingLeft: spacing.xs },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingRight: spacing.base,
      borderBottomWidth: 1,
      borderBottomColor: '#F1F1F4',
    },
    bar: { width: 4, alignSelf: 'stretch', borderRadius: 2, marginVertical: 2 },
    rowText: { flex: 1, paddingLeft: spacing.md, paddingVertical: spacing.sm, gap: 3 },
    rowTitle: { color: colors.textSecondary, fontSize: 13, fontFamily: fonts.regular },
    rowSubject: { color: '#1F2937', fontSize: 14, fontFamily: fonts.semibold },
    status: { fontSize: 11, fontFamily: fonts.semibold, marginLeft: spacing.sm, marginRight: 2 },
    cards: { marginTop: spacing.lg, paddingHorizontal: spacing.base, gap: 12 },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.base,
      minHeight: 76,
      paddingHorizontal: spacing.md,
      borderRadius: 12,
      borderWidth: 1,
      backgroundColor: colors.surface,
    },
    cardIcon: {
      width: 48,
      height: 48,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: { flex: 1, color: '#111827', fontSize: 16, fontFamily: fonts.medium },
    incompleteBadge: {
      minWidth: 26,
      height: 26,
      borderRadius: radii.full,
      backgroundColor: STATUS_COLOR.pending,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 7,
      marginRight: -10,
    },
    incompleteText: { color: '#FFFFFF', fontSize: 13, fontFamily: fonts.bold },
    subjectHead: {
      marginTop: spacing.base,
      paddingHorizontal: spacing.sm,
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    subjectHeadText: { fontSize: 15, fontFamily: fonts.semibold },
  });
}
