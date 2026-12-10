import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Bell,
  BellRing,
  CheckSquare,
  ChevronDown,
  ArrowLeft,
  ChevronUp,
  Megaphone,
} from 'lucide-react-native';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NoticeDto } from '@school-erp/api-client';
import { fonts } from '@/theme/fonts';
import { useFormat } from '@/i18n';
import { StudentData } from '@/core/api/student-data';

const ACCENT = '#4B18AA';
const RED = '#E11D2E';
const DAY_MONTH = { day: 'numeric', month: 'short' } as const;
const DATE_TIME = { dateStyle: 'medium', timeStyle: 'short' } as const;

const TAB_KEYS = ['new', 'read'] as const;
type Tab = (typeof TAB_KEYS)[number];

const titleCase = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

/**
 * School Notices, laid out like Notifications: header with back, "N new" and a bell, New / Read
 * pills, one card of rows (icon, title, category and date, dot while new) and an outlined "Mark
 * all as read". Opening a notice marks it read. Read state lives on this screen only (MOCK data).
 */
export function SchoolNoticesScreen() {
  const router = useRouter();
  const { t } = useTranslation(['notices', 'common']);
  const f = useFormat();
  const [notices, setNotices] = useState<NoticeDto[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('new');
  const [openId, setOpenId] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    void StudentData.notices()
      .then(
        (data) => setNotices(data),
        () => undefined,
      )
      .finally(() => setLoading(false));
  }, []);

  const unread = notices.filter((n) => !readIds.has(n.id));
  const read = notices.filter((n) => readIds.has(n.id));
  // A notice opened in the New tab stays there until the tab is left, so the list does not jump.
  const shown = tab === 'new' ? notices.filter((n) => !readIds.has(n.id) || seen.has(n.id)) : read;

  const markRead = (id: string) => setReadIds((prev) => new Set(prev).add(id));
  const markAllRead = () => setReadIds(new Set(notices.map((n) => n.id)));
  const switchTab = (key: Tab) => {
    setTab(key);
    setSeen(new Set());
    setOpenId(null);
  };
  /** Tap a notice: it opens right here (a drop-down) and is marked read; tap again to close. */
  const toggle = (id: string) => {
    markRead(id);
    setSeen((prev) => new Set(prev).add(id));
    setOpenId((cur) => (cur === id ? null : id));
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          testID="notices-back"
          accessibilityRole="button"
          accessibilityLabel={t('common:actions.goBack')}
          onPress={back}
          style={styles.headerButton}
        >
          <ArrowLeft size={scaled(24)} color="#111827" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            {t('title')}
          </Text>
          <Text style={styles.sub}>
            {unread.length ? t('newCount', { count: unread.length }) : t('caughtUp')}
          </Text>
        </View>
        <View style={styles.headerButton} accessibilityLabel={t('bellA11y')}>
          <Bell size={scaled(20)} color="#111827" />
          {unread.length > 0 ? <View style={styles.bellDot} /> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <StateView state="loading" title={t('loading')} />
        ) : notices.length === 0 ? (
          <StateView state="empty" title={t('empty')} description={t('emptyBody')} />
        ) : (
          <>
            <View style={styles.tabs} accessibilityRole="tablist">
              {TAB_KEYS.map((key) => {
                const active = tab === key;
                const label =
                  key === 'new'
                    ? t('tabNew', { count: unread.length })
                    : t('tabRead', { count: read.length });
                return (
                  <Pressable
                    key={key}
                    testID={`notice-tab-${key}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => switchTab(key)}
                    style={[styles.tab, active && styles.tabActive]}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {shown.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.empty}>{tab === 'new' ? t('noNew') : t('noRead')}</Text>
              </View>
            ) : (
              <View style={styles.card}>
                {shown.map((n, i) => {
                  const isNew = !readIds.has(n.id);
                  const Icon = n.isImportant ? BellRing : Megaphone;
                  const isOpen = openId === n.id;
                  return (
                    <View key={n.id} style={i < shown.length - 1 && styles.rowDivider}>
                      <Pressable
                        testID={`notice-${n.id}`}
                        accessibilityRole="button"
                        accessibilityState={{ expanded: isOpen }}
                        accessibilityLabel={[
                          n.title,
                          n.isImportant ? t('important') : '',
                          isNew ? t('newLabel') : '',
                        ]
                          .filter(Boolean)
                          .join(', ')}
                        onPress={() => toggle(n.id)}
                        style={styles.row}
                      >
                        <View style={[styles.iconBox, n.isImportant && styles.iconBoxImportant]}>
                          <Icon size={scaled(18)} color={n.isImportant ? RED : ACCENT} />
                        </View>
                        <View style={styles.rowText}>
                          <Text style={styles.rowTitle} numberOfLines={isOpen ? undefined : 2}>
                            {n.title}
                          </Text>
                          <Text style={styles.rowMeta}>
                            {titleCase(n.category)} · {f.date(n.publishedAt, DAY_MONTH)}
                          </Text>
                        </View>
                        {isNew ? (
                          <View style={styles.dot} accessibilityLabel={t('newLabel')} />
                        ) : null}
                        {isOpen ? (
                          <ChevronUp size={scaled(18)} color="#6B7280" />
                        ) : (
                          <ChevronDown size={scaled(18)} color="#6B7280" />
                        )}
                      </Pressable>
                      {isOpen ? (
                        <View style={styles.body} testID={`notice-body-${n.id}`}>
                          <Text style={styles.bodyText}>{n.content}</Text>
                          <Text style={styles.bodyMeta}>
                            {t('detail.publishedBy')}{' '}
                            <Text style={styles.bodyMetaStrong}>{n.authorName}</Text>
                            {' · '}
                            {f.date(n.publishedAt, DATE_TIME)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}

            {tab === 'new' && unread.length > 0 ? (
              <Pressable
                testID="mark-all-notices-read"
                accessibilityRole="button"
                onPress={markAllRead}
                style={styles.markAll}
              >
                <CheckSquare size={scaled(18)} color="#111827" />
                <Text style={styles.markAllText}>{t('markAll')}</Text>
              </Pressable>
            ) : null}
          </>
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
  headerText: { flex: 1 },
  title: { color: '#111827', fontSize: 17, fontFamily: fonts.bold },
  sub: { color: '#6B7280', fontSize: 12.5, fontFamily: fonts.medium, marginTop: 1 },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: RED,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 28 },
  tabs: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  tab: { height: 38, paddingHorizontal: 16, borderRadius: 10, justifyContent: 'center' },
  tabActive: { backgroundColor: ACCENT },
  tabText: { color: '#6B7280', fontSize: 14, fontFamily: fonts.semibold },
  tabTextActive: { color: '#FFFFFF' },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E4F3',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#F1F1F4' },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: '#F3F0FB',
    borderWidth: 1,
    borderColor: '#E8E4F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxImportant: { backgroundColor: '#FDECEF', borderColor: '#F8CBD2' },
  rowText: { flex: 1 },
  rowTitle: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  rowMeta: { color: '#6B7280', fontSize: 13, fontFamily: fonts.medium, marginTop: 3 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: ACCENT },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingLeft: 74,
  },
  bodyText: { color: '#374151', fontSize: 14, lineHeight: 21, fontFamily: fonts.regular },
  bodyMeta: { color: '#6B7280', fontSize: 12.5, fontFamily: fonts.medium, marginTop: 10 },
  bodyMetaStrong: { color: '#111827', fontFamily: fonts.semibold },
  empty: {
    color: '#6B7280',
    fontSize: 14,
    fontFamily: fonts.medium,
    textAlign: 'center',
    padding: 28,
  },
  markAll: {
    marginTop: 16,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1DCF0',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  markAllText: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
});
