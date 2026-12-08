import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { useMySyllabi } from '@/api/account';
import type { MySyllabusChapter } from '@/api/types';
import { fonts } from '@/theme/fonts';
import {
  SYLLABUS_BLUE as BLUE,
  SyllabusHeader,
  SyllabusLoadState,
  subjectStyle,
} from '../components/SyllabusKit';

/** Matches chapter title or a topic, ignoring case. */
export function matchesChapter(c: MySyllabusChapter, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || [c.title, ...c.topics].some((s) => s.toLowerCase().includes(q));
}

/**
 * One subject's published syllabus: the chapters in the school's order, grouped under their unit
 * or part when the textbook has one. Chapters with topics open them; the others are not tappable. No teaching progress in V1.
 * Data: GET /my-syllabi (cached from the Syllabus home).
 */
export function SyllabusSubjectScreen() {
  const router = useRouter();
  const { t } = useTranslation('syllabus');
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError, refetch } = useMySyllabi();
  const syllabus = data?.items.find((s) => s.id === id);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  const header = (
    <SyllabusHeader
      title={syllabus?.subjectName ?? t('title')}
      testID="syllabus-subject"
      searching={searching}
      query={query}
      placeholder={t('searchChapters')}
      onSearchChange={setQuery}
      onToggleSearch={() => {
        if (searching) setQuery('');
        setSearching((s) => !s);
      }}
    />
  );

  if (!syllabus) {
    return (
      <Screen>
        {header}
        {data ? (
          <StateView state="empty" title={t('subjectNotFound')} />
        ) : (
          <SyllabusLoadState isLoading={isLoading} isError={isError} onRetry={refetch} />
        )}
      </Screen>
    );
  }

  const look = subjectStyle(syllabus.subjectName);
  const Icon = look.icon;
  const chapters = syllabus.chapters.filter((c) => matchesChapter(c, query));

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      {header}

      <View style={styles.summary}>
        <View style={[styles.tile, { backgroundColor: look.tile }]}>
          <Icon size={scaled(18)} color="#FFFFFF" />
        </View>
        <Text style={styles.summaryText}>
          {t('chapterCount', { count: syllabus.chapters.length })}
        </Text>
      </View>

      {chapters.length === 0 ? (
        <StateView state="empty" title={t('noChapters')} description={t('tryAnother')} />
      ) : (
        <View style={styles.list}>
          {chapters.map((c, i) => {
            const unit = c.section && c.section !== chapters[i - 1]?.section ? c.section : null;
            const topics = c.topics.length;
            const label = t('chapterA11y', { no: c.chapterNo ?? c.sortOrder, title: c.title });
            const inner = (
              <>
                <View style={styles.number}>
                  <Text style={styles.numberText}>{c.chapterNo ?? c.sortOrder}</Text>
                </View>
                <View style={styles.chapterText}>
                  <Text style={styles.chapterTitle} numberOfLines={2}>
                    {c.title}
                  </Text>
                  {topics > 0 ? (
                    <Text style={styles.chapterSub}>{t('topicCount', { count: topics })}</Text>
                  ) : null}
                </View>
              </>
            );
            return (
              <View key={c.id}>
                {unit ? <Text style={styles.unit}>{unit}</Text> : null}
                {topics > 0 ? (
                  <Pressable
                    testID={`chapter-${c.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={() =>
                      router.push({
                        pathname: '/syllabus/chapter/[chapterId]',
                        params: { chapterId: c.id },
                      })
                    }
                    style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                  >
                    {inner}
                    <ChevronRight size={scaled(16)} color="#9CA3AF" />
                  </Pressable>
                ) : (
                  // No topics: nothing to open, so not tappable and no chevron.
                  <View
                    testID={`chapter-${c.id}`}
                    accessible
                    accessibilityLabel={label}
                    style={styles.card}
                  >
                    {inner}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F1F4',
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: { flex: 1, color: '#111827', fontSize: 13, fontFamily: fonts.semibold },
  list: { paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  unit: {
    color: '#6B7280',
    fontSize: 11,
    fontFamily: fonts.semibold,
    marginTop: 8,
    marginBottom: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F1F4',
    shadowColor: '#1F2937',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardPressed: { backgroundColor: '#FAFAFB' },
  number: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: '#E5EEFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { color: BLUE, fontSize: 12, fontFamily: fonts.bold },
  chapterText: { flex: 1 },
  chapterTitle: { color: '#111827', fontSize: 12.5, fontFamily: fonts.semibold },
  chapterSub: { color: '#6B7280', fontSize: 10, fontFamily: fonts.regular, marginTop: 2 },
});
