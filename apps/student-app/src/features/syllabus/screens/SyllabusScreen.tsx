import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen, StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { useMySyllabi } from '@/api/account';
import type { MySyllabus } from '@/api/types';
import { fonts } from '@/theme/fonts';
import { homeImages } from '@/theme/images';
import { SyllabusHeader, SyllabusLoadState, subjectStyle } from '../components/SyllabusKit';

/** Matches subject name, ignoring case. */
export function matchesSubject(syllabus: MySyllabus, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || syllabus.subjectName.toLowerCase().includes(q);
}

/**
 * Syllabus home, built to the approved design: "Learn, Grow, Achieve" banner and one card per
 * subject the school has published a syllabus for, with its chapter count. Cards open the chapter
 * list. No teaching progress in V1. Data: GET /my-syllabi.
 */
export function SyllabusScreen() {
  const router = useRouter();
  const { t } = useTranslation('syllabus');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const { data, isLoading, isError, refetch } = useMySyllabi();
  const items = data?.items ?? [];
  const subjects = items.filter((s) => matchesSubject(s, query));

  return (
    <Screen scrollable contentContainerStyle={styles.content}>
      <SyllabusHeader
        title={t('title')}
        testID="syllabus"
        searching={searching}
        query={query}
        placeholder={t('searchSubjects')}
        onSearchChange={setQuery}
        onToggleSearch={() => {
          if (searching) setQuery('');
          setSearching((s) => !s);
        }}
      />

      <View style={styles.banner}>
        <View style={styles.bannerArt}>
          <Image source={homeImages.books} style={styles.books} resizeMode="contain" />
        </View>
        <View style={styles.bannerTextBox}>
          <Text style={styles.bannerText}>{t('banner.learn')}</Text>
          <Text style={styles.bannerText}>{t('banner.grow')}</Text>
          <Text style={styles.bannerText}>{t('banner.achieve')}</Text>
        </View>
      </View>

      {!data ? (
        <SyllabusLoadState isLoading={isLoading} isError={isError} onRetry={refetch} />
      ) : items.length === 0 ? (
        <StateView
          state="empty"
          testID="syllabus-empty"
          title={t('empty.title')}
          description={t('empty.student')}
        />
      ) : (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{t('subjects')}</Text>
            <Text style={styles.sectionCount}>{t('subjectCount', { n: subjects.length })}</Text>
          </View>

          {subjects.length === 0 ? (
            <StateView state="empty" title={t('noSubjects')} description={t('tryAnother')} />
          ) : (
            <View style={styles.list}>
              {subjects.map((s) => {
                const look = subjectStyle(s.subjectName);
                const n = s.chapters.length;
                const Icon = look.icon;
                return (
                  <Pressable
                    key={s.id}
                    testID={`syllabus-subject-${s.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={t('subjectA11y', { name: s.subjectName, n })}
                    onPress={() =>
                      router.push({ pathname: '/syllabus/[id]', params: { id: s.id } })
                    }
                    style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                  >
                    <View style={[styles.tile, { backgroundColor: look.tile }]}>
                      <Icon size={scaled(20)} color="#FFFFFF" />
                    </View>
                    <View style={styles.cardBody}>
                      <Text style={styles.subject}>{s.subjectName}</Text>
                      <Text style={styles.chapters}>{t('chapterCount', { count: n })}</Text>
                    </View>
                    <ChevronRight size={scaled(18)} color="#6B7280" />
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  banner: {
    marginHorizontal: 16,
    marginTop: 4,
    height: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: '#E3EEFC',
  },
  bannerArt: { width: 72, height: 80, alignItems: 'center', justifyContent: 'center' },
  books: { width: 72, height: 72 },
  bannerTextBox: { flex: 1 },
  bannerText: {
    color: '#1E3A8A',
    fontSize: 16,
    lineHeight: 21,
    fontFamily: fonts.semibold,
    fontStyle: 'italic',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 18,
  },
  sectionTitle: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  sectionCount: { color: '#6B7280', fontSize: 11, fontFamily: fonts.regular },
  list: { paddingHorizontal: 16, paddingTop: 10, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 8,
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
  pressed: { backgroundColor: '#FAFAFB' },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1 },
  subject: { color: '#111827', fontSize: 14, fontFamily: fonts.bold },
  chapters: { color: '#6B7280', fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
});
