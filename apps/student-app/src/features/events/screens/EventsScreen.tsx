import React, { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts } from '@/theme/fonts';
import { useFormat } from '@/i18n';
import { mockEvents, type MockEvent } from '@/mock/events';

const ACCENT = '#4B18AA';
const DAY = { day: 'numeric' } as const;
const MONTH = { month: 'short' } as const;

/**
 * Events: upcoming school events first (soonest at the top), then past ones, each as a card with
 * a date badge, title, time and venue, and what the event is about. MOCK data only.
 */
export function EventsScreen() {
  const router = useRouter();
  const { t } = useTranslation(['dashboard', 'common']);
  const f = useFormat();
  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);
  const { upcoming, past } = useMemo(() => {
    const all = mockEvents(today).sort((a, b) => a.date.getTime() - b.date.getTime());
    return {
      upcoming: all.filter((e) => e.date.getTime() >= today.getTime()),
      past: all.filter((e) => e.date.getTime() < today.getTime()).reverse(),
    };
  }, [today]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  const card = (e: MockEvent, dim: boolean) => (
    <View key={e.id} testID={`event-${e.id}`} style={[styles.card, dim && styles.cardDim]}>
      <View style={[styles.badge, dim && styles.badgeDim]}>
        <Text style={styles.badgeDay}>{f.date(e.date, DAY)}</Text>
        <Text style={styles.badgeMonth}>{f.date(e.date, MONTH)}</Text>
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{e.title}</Text>
        <Text style={styles.cardMeta}>
          {t('eventsPage.at', {
            time: f.time(new Date(e.date.getTime() + e.start * 60 * 1000), {
              hour: 'numeric',
              minute: '2-digit',
            }),
            venue: e.venue,
          })}
        </Text>
        <Text style={styles.cardBody}>{e.description}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable
          testID="events-back"
          accessibilityRole="button"
          accessibilityLabel={t('common:actions.goBack')}
          onPress={back}
          style={styles.headerButton}
        >
          <ArrowLeft size={scaled(24)} color="#111827" />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          {t('eventsPage.title')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>{t('eventsPage.upcoming')}</Text>
        {upcoming.length === 0 ? (
          <Text style={styles.empty}>{t('eventsPage.noUpcoming')}</Text>
        ) : (
          upcoming.map((e) => card(e, false))
        )}

        <Text style={[styles.section, styles.sectionGap]}>{t('eventsPage.past')}</Text>
        {past.length === 0 ? (
          <Text style={styles.empty}>{t('eventsPage.noPast')}</Text>
        ) : (
          past.map((e) => card(e, true))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  headerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#111827', fontSize: 17, fontFamily: fonts.bold },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 28 },
  section: { color: ACCENT, fontSize: 15, fontFamily: fonts.bold, marginBottom: 10 },
  sectionGap: { marginTop: 22 },
  empty: { color: '#6B7280', fontSize: 14, fontFamily: fonts.medium, paddingVertical: 12 },
  card: {
    flexDirection: 'row',
    gap: 14,
    padding: 14,
    marginBottom: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E4F3',
    backgroundColor: '#FFFFFF',
  },
  cardDim: { backgroundColor: '#FAFAFB' },
  badge: {
    width: 54,
    height: 58,
    borderRadius: 12,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDim: { backgroundColor: '#9CA3AF' },
  badgeDay: { color: '#FFFFFF', fontSize: 20, fontFamily: fonts.bold },
  badgeMonth: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: fonts.medium,
    textTransform: 'uppercase',
  },
  cardText: { flex: 1 },
  cardTitle: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  cardMeta: { color: ACCENT, fontSize: 12.5, fontFamily: fonts.semibold, marginTop: 3 },
  cardBody: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: fonts.regular,
    marginTop: 6,
  },
});
