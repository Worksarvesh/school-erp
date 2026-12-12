import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Bell,
  CheckSquare,
  ArrowLeft,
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
import { useFormat } from '@/i18n';
import { useAccount } from '@/api/account';
import { studentApi } from '@/api/studentApi';
import type { MyNotifications } from '@/api/types';
import { isRouteEnabled } from '@/config/features';
import { isLive } from '@/core/api/live';
import { MockStudentServices } from '../../../core/mocks/mock-services.js';
import { examReminders } from '../examReminders';

const ACCENT = '#4B18AA';
const RED = '#E11D2E';
const WHEN = { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' } as const;

const EXAM_TIMETABLE_ROUTE = '/examinations/timetable';
/** Exam reminders are made on the device, so their "read" state is kept here, not in the mock service. */
const readReminders = new Set<string>();
const isReminder = (id: string) => id.startsWith('exam-reminder-');

/** An API notification as the screen shows it; a new assignment opens Home Work. */
function fromApi(n: MyNotifications['items'][number]): NotificationDto {
  const homework = n.kind.startsWith('homework.');
  return {
    id: n.id,
    title: n.title,
    body: n.body ?? '',
    type: homework ? 'homework' : 'general',
    createdAt: n.createdAt,
    readAt: n.readAt,
    targetRoute: homework ? '/homework' : null,
  };
}

const TAB_KEYS = ['new', 'read'] as const;
type Tab = (typeof TAB_KEYS)[number];

const ICONS: Record<NotificationDto['type'], LucideIcon> = {
  homework: PenLine,
  attendance: ClipboardCheck,
  exam: FileText,
  fee: IndianRupee,
  general: Megaphone,
};

/**
 * Notifications, laid out like the staff app: a header with a back button, "N new" and a bell, New
 * and Read pills, one card of rows (icon, title, time, dot while unread) and an outlined "Mark all
 * as read" under the list. Tap a row to mark it read. Live: the student's own notifications from
 * the API (a new assignment today; AUDIT.md finding 15). Sample mode: sample data and exam reminders.
 */
export function NotificationCenterScreen() {
  const router = useRouter();
  const { t } = useTranslation(['notifications', 'common']);
  const f = useFormat();
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [tab, setTab] = useState<Tab>('new');

  const { student } = useAccount();
  const schoolId = student?.school.id;

  useEffect(() => {
    if (!isLive) return;
    if (!schoolId) return;
    void studentApi.notifications(schoolId).then(
      (r) => setNotifications(r.items.map(fromApi)),
      () => setNotifications([]),
    );
  }, [schoolId]);

  useEffect(() => {
    if (isLive) return;
    // Notifications of a switched-off module (e.g. fee reminders) are not shown.
    void MockStudentServices.getNotifications().then((list) => {
      const reminders: NotificationDto[] = examReminders().map((r) => ({
        id: r.id,
        title: t('examIn', { count: r.daysLeft, subject: r.subject, exam: r.exam }),
        body: '',
        type: 'exam',
        createdAt: r.createdAt,
        readAt: readReminders.has(r.id) ? r.createdAt : null,
        targetRoute: EXAM_TIMETABLE_ROUTE,
      }));
      setNotifications(
        [...reminders, ...list].filter((n) => !n.targetRoute || isRouteEnabled(n.targetRoute)),
      );
    });
  }, [t]);

  const unread = notifications.filter((n) => !n.readAt);
  const read = notifications.filter((n) => n.readAt);
  const shown = tab === 'new' ? unread : read;

  const markOneRead = async (id: string) => {
    if (isLive) {
      if (schoolId) await studentApi.markNotificationRead(schoolId, id).catch(() => {});
    } else if (isReminder(id)) readReminders.add(id);
    else await MockStudentServices.markNotificationAsRead(id);
  };

  const markRead = async (n: NotificationDto) => {
    await markOneRead(n.id);
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((p) => (p.id === n.id ? { ...p, readAt: now } : p)));
    if ((isLive || isReminder(n.id)) && n.targetRoute) router.push(n.targetRoute as never);
  };

  const markAllRead = async () => {
    if (isLive) {
      if (schoolId) await studentApi.markAllNotificationsRead(schoolId).catch(() => {});
    } else await Promise.all(unread.map((n) => markOneRead(n.id)));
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
        <View style={styles.headerButton} accessibilityLabel={t('title')}>
          <Bell size={scaled(20)} color="#111827" />
          {unread.length > 0 ? <View style={styles.bellDot} /> : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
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
            <Text style={styles.empty}>{tab === 'new' ? t('noNew') : t('noRead')}</Text>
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
                  accessibilityLabel={isNew ? `${n.title}, ${t('new')}` : n.title}
                  disabled={!isNew && !isReminder(n.id)}
                  onPress={() => void markRead(n)}
                  style={[styles.row, i < shown.length - 1 && styles.rowDivider]}
                >
                  <View style={styles.iconBox}>
                    <Icon size={scaled(18)} color={ACCENT} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{n.title}</Text>
                    <Text style={styles.rowTime}>{f.date(n.createdAt, WHEN)}</Text>
                  </View>
                  {isNew ? <View style={styles.dot} accessibilityLabel={t('new')} /> : null}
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
            <Text style={styles.markAllText}>{t('markAll')}</Text>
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
