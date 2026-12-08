import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView, StyleSheet, Text } from '@school-erp/ui';
import { useMySyllabi } from '@/api/account';
import type { MySyllabi, MySyllabus, MySyllabusChapter } from '@/api/types';
import { fonts } from '@/theme/fonts';
import { SYLLABUS_BLUE, SyllabusHeader, SyllabusLoadState } from '../components/SyllabusKit';

/** The chapter with this id, and its subject's syllabus. */
export function findChapter(
  data: MySyllabi,
  chapterId: string,
): { syllabus: MySyllabus; chapter: MySyllabusChapter } | undefined {
  for (const s of data.items) {
    const chapter = s.chapters.find((c) => c.id === chapterId);
    if (chapter) return { syllabus: s, chapter };
  }
  return undefined;
}

/**
 * One chapter of a published syllabus: subject, unit, chapter number and title, then its topics
 * as the school published them. No teaching progress in V1. Data: GET /my-syllabi.
 */
export function SyllabusChapterScreen() {
  const { t: tr } = useTranslation('syllabus');
  const { chapterId } = useLocalSearchParams<{ chapterId: string }>();
  const { data, isLoading, isError, refetch } = useMySyllabi();
  const found = data && chapterId ? findChapter(data, chapterId) : undefined;
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');

  const header = (
    <SyllabusHeader
      title={
        found
          ? tr('chapterNo', { no: found.chapter.chapterNo ?? found.chapter.sortOrder })
          : tr('chapter')
      }
      testID="syllabus-chapter"
      searching={searching}
      query={query}
      placeholder={tr('searchTopics')}
      onSearchChange={setQuery}
      onToggleSearch={() => {
        if (searching) setQuery('');
        setSearching((s) => !s);
      }}
    />
  );

  if (!found) {
    return (
      <Screen>
        {header}
        {data ? (
          <StateView state="empty" title={tr('chapterNotFound')} />
        ) : (
          <SyllabusLoadState isLoading={isLoading} isError={isError} onRetry={refetch} />
        )}
      </Screen>
    );
  }

  const { syllabus, chapter } = found;
  const topics = chapter.topics;
  const q = query.trim().toLowerCase();
  const shown = topics.filter((s) => !q || s.toLowerCase().includes(q));

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      {header}

      <View style={styles.summary}>
        <Text style={styles.subject}>
          {chapter.section ? `${syllabus.subjectName} · ${chapter.section}` : syllabus.subjectName}
        </Text>
        <Text style={styles.chapterTitle}>{chapter.title}</Text>
      </View>

      {topics.length === 0 ? (
        <StateView state="empty" testID="topics-none" title={tr('noTopicsListed')} />
      ) : shown.length === 0 ? (
        <StateView state="empty" title={tr('noTopics')} description={tr('tryAnother')} />
      ) : (
        <View testID="topics">
          <View style={styles.groupHeader}>
            <Text style={styles.groupTitle}>{tr('topics')}</Text>
            <Text style={styles.groupCount}>{shown.length}</Text>
          </View>
          <View style={styles.list}>
            {shown.map((title, i) => (
              <View key={`${i}-${title}`} style={styles.card} testID={`topic-${i + 1}`}>
                <View style={styles.dot} />
                <Text style={styles.topicTitle}>{title}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  summary: {
    marginHorizontal: 16,
    marginTop: 4,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#F5F8FF',
    borderWidth: 1,
    borderColor: '#E3EBFD',
  },
  subject: { color: SYLLABUS_BLUE, fontSize: 12, fontFamily: fonts.semibold },
  chapterTitle: { color: '#111827', fontSize: 17, fontFamily: fonts.bold, marginTop: 2 },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 20,
  },
  groupTitle: { color: '#111827', fontSize: 14, fontFamily: fonts.bold },
  groupCount: { color: '#6B7280', fontSize: 12, fontFamily: fonts.medium },
  list: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1F1F4',
  },
  dot: { width: 8, height: 8, borderRadius: 999, backgroundColor: SYLLABUS_BLUE },
  topicTitle: { flex: 1, color: '#111827', fontSize: 12.5, fontFamily: fonts.semibold },
});
