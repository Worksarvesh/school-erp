import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, BellRing, CheckSquare, ChevronLeft, Megaphone } from 'lucide-react-native';
import { StateView, StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NoticeDto } from '@school-erp/api-client';
import { fonts } from '@/theme/fonts';
import { MockStudentServices } from '../../../core/mocks/mock-services.js';

const ACCENT = '#4B18AA';
const RED = '#E11D2E';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Tab = 'new' | 'read';

/** "17 Nov" with fixed English month names (no locale dependence). */
function formatDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()] ?? ''}`;
}

const titleCase = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

/**
 * School Notices, laid out like Notifications: header with back, "N new" and a bell, New / Read
 * pills, one card of rows (icon, title, category and date, dot while new) and an outlined "Mark
 * all as read". Opening a notice marks it read. Read state lives on this screen only (MOCK data).
 */
export function SchoolNoticesScreen() {
  const router = useRouter();
  const [notices, setNotices] = useState<NoticeDto[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('new');

  useEffect(() => {
    void MockStudentServices.getNotices()
      .then((data) => setNotices(data))
      .finally(() => setLoading(false));
  }, []);

  const unread = notices.filter((n) => !readIds.has(n.id));
  const read = notices.filter((n) => readIds.has(n.id));
  const shown = tab === 'new' ? unread : read;

  const markRead = (id: string) => setReadIds((prev) => new Set(prev).add(id));
  const markAllRead = () => setReadIds(new Set(notices.map((n) => n.id)));
  const open = (id: string) => {
    markRead(id);
    router.push({ pathname: '/notices/[id]', params: { id } });
  };
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          testID="notices-back"
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={back}
          style={styles.headerButton}
        >
          <ChevronLeft size={scaled(22)} color="#111827" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            School Notices
          </Text>
          <Text style={styles.sub}>{unread.length ? `${unread.length} new` : 'All caught up'}</Text>
        </View>
        <View style={styles.headerButton} accessibilityLabel="Notices">
          <Bell size={scaled(20)} color="#111827" />
          {unread.length > 0 ? <View style={styles.bellDot} /> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <StateView state="loading" title="Loading notices..." />
        ) : notices.length === 0 ? (
          <StateView
            state="empty"
            title="No notices"
            description="There are no active notices at this time."
          />
        ) : (
          <>
            <View style={styles.tabs} accessibilityRole="tablist">
              {(
                [
                  ['new', `New (${unread.length})`],
                  ['read', `Read (${read.length})`],
                ] as const
              ).map(([key, label]) => {
                const active = tab === key;
                return (
                  <Pressable
                    key={key}
                    testID={`notice-tab-${key}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setTab(key)}
                    style={[styles.tab, active && styles.tabActive]}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {shown.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.empty}>
                  {tab === 'new' ? 'No new notices.' : 'Nothing read yet.'}
                </Text>
              </View>
            ) : (
              <View style={styles.card}>
                {shown.map((n, i) => {
                  const isNew = !readIds.has(n.id);
                  const Icon = n.isImportant ? BellRing : Megaphone;
                  return (
                    <Pressable
                      key={n.id}
                      testID={`notice-${n.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${n.title}${n.isImportant ? ', important' : ''}${isNew ? ', new' : ''}`}
                      onPress={() => open(n.id)}
                      style={[styles.row, i < shown.length - 1 && styles.rowDivider]}
                    >
                      <View style={[styles.iconBox, n.isImportant && styles.iconBoxImportant]}>
                        <Icon size={scaled(18)} color={n.isImportant ? RED : ACCENT} />
                      </View>
                      <View style={styles.rowText}>
                        <Text style={styles.rowTitle} numberOfLines={2}>
                          {n.title}
                        </Text>
                        <Text style={styles.rowMeta}>
                          {titleCase(n.category)} · {formatDay(n.publishedAt)}
                        </Text>
                      </View>
                      {isNew ? <View style={styles.dot} accessibilityLabel="New" /> : null}
                    </Pressable>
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
                <Text style={styles.markAllText}>Mark all as read</Text>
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
    backgroundColor: '#F6F4FC',
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E4F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
