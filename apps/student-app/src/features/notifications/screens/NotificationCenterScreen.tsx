import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Bell,
  CheckSquare,
  ChevronLeft,
  ClipboardCheck,
  FileText,
  IndianRupee,
  Megaphone,
  PenLine,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, Text, scaled } from '@school-erp/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NotificationDto } from '@school-erp/api-client';
import { fonts } from '@/theme/fonts';
import { MockStudentServices } from '../../../core/mocks/mock-services.js';

const ACCENT = '#4B18AA';
const RED = '#E11D2E';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Tab = 'new' | 'read';

const ICONS: Record<NotificationDto['type'], LucideIcon> = {
  homework: PenLine,
  attendance: ClipboardCheck,
  exam: FileText,
  fee: IndianRupee,
  general: Megaphone,
};

/** "17 Nov, 3:00 pm" with fixed English month names (no locale dependence). */
function formatWhen(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS[d.getMonth()] ?? ''}, ${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'am' : 'pm'}`;
}

/**
 * Notifications, laid out like the staff app: a header with a back button, "N new" and a bell, New
 * and Read pills, one card of rows (icon, title, time, dot while unread) and an outlined "Mark all
 * as read" under the list. Tap a row to mark it read. MOCK data only.
 */
export function NotificationCenterScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [tab, setTab] = useState<Tab>('new');

  useEffect(() => {
    void MockStudentServices.getNotifications().then((list) => setNotifications([...list]));
  }, []);

  const unread = notifications.filter((n) => !n.readAt);
  const read = notifications.filter((n) => n.readAt);
  const shown = tab === 'new' ? unread : read;

  const markRead = async (id: string) => {
    await MockStudentServices.markNotificationAsRead(id);
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: now } : n)));
  };

  const markAllRead = async () => {
    await Promise.all(unread.map((n) => MockStudentServices.markNotificationAsRead(n.id)));
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: now })));
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable
          testID="notifications-back"
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={back}
          style={styles.headerButton}
        >
          <ChevronLeft size={scaled(22)} color="#111827" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            Notifications
          </Text>
          <Text style={styles.sub}>{unread.length ? `${unread.length} new` : 'All caught up'}</Text>
        </View>
        <View style={styles.headerButton} accessibilityLabel="Notifications">
          <Bell size={scaled(20)} color="#111827" />
          {unread.length > 0 ? <View style={styles.bellDot} /> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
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
                testID={`notif-tab-${key}`}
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
              {tab === 'new' ? 'No new notifications.' : 'Nothing read yet.'}
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            {shown.map((n, i) => {
              const Icon = ICONS[n.type] ?? Megaphone;
              const isNew = !n.readAt;
              return (
                <Pressable
                  key={n.id}
                  testID={`notification-${n.id}`}
                  accessibilityRole={isNew ? 'button' : 'text'}
                  accessibilityLabel={`${n.title}${isNew ? ', new' : ''}`}
                  disabled={!isNew}
                  onPress={() => void markRead(n.id)}
                  style={[styles.row, i < shown.length - 1 && styles.rowDivider]}
                >
                  <View style={styles.iconBox}>
                    <Icon size={scaled(18)} color={ACCENT} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{n.title}</Text>
                    <Text style={styles.rowTime}>{formatWhen(n.createdAt)}</Text>
                  </View>
                  {isNew ? <View style={styles.dot} accessibilityLabel="New" /> : null}
                </Pressable>
              );
            })}
          </View>
        )}

        {tab === 'new' && unread.length > 0 ? (
          <Pressable
            testID="mark-all-read"
            accessibilityRole="button"
            onPress={() => void markAllRead()}
            style={styles.markAll}
          >
            <CheckSquare size={scaled(18)} color="#111827" />
            <Text style={styles.markAllText}>Mark all as read</Text>
          </Pressable>
        ) : null}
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
  rowText: { flex: 1 },
  rowTitle: { color: '#111827', fontSize: 15, fontFamily: fonts.bold },
  rowTime: { color: '#6B7280', fontSize: 13, fontFamily: fonts.medium, marginTop: 3 },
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
