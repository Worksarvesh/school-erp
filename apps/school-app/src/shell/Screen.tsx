import React from 'react';
import { useRouter } from 'expo-router';
import { HeaderBar, Page, PageTitle, initials, type Accent } from '@/ui';
import { useSession } from '@/state/session';
import { useDb } from '@/core/local/db';
import { CONSOLE_LABEL, workspaceOf } from '@/core/navigation/workspace';
import { useUnreadCount } from './hooks';

/**
 * Every signed-in screen. Tab screens show the school in the header and a big title in the body;
 * stacked screens show a back button and their title in the header.
 */
export function Screen({
  title,
  sub,
  tab,
  greet,
  accent,
  children,
  dock,
  onRefresh,
  refreshing,
  hideTitle,
}: {
  title: string;
  sub?: string;
  tab?: boolean;
  greet?: boolean;
  accent?: Accent;
  children: React.ReactNode;
  dock?: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  hideTitle?: boolean;
}) {
  const router = useRouter();
  const active = useSession((s) => s.active);
  const name = useSession((s) => s.me?.fullName ?? '');
  const branding = useDb((db) => db.branding);
  const unread = useUnreadCount();
  const school = branding?.displayName || active?.schoolName || 'School';
  const console = active ? CONSOLE_LABEL[workspaceOf(active.permissions)] : '';
  const actions = [
    {
      icon: 'bell' as const,
      label: unread ? `Notifications, ${unread} new` : 'Notifications',
      dot: unread > 0,
      onPress: () => router.push('/notifications'),
    },
    ...(tab
      ? [
          {
            label: 'Profile and settings',
            text: initials(name || active?.roleLabel || '?'),
            onPress: () => router.push('/(app)/(tabs)/more'),
          },
        ]
      : []),
  ];
  return (
    <Page
      header={
        tab ? (
          <HeaderBar mono={branding?.mono} title={school} sub={console} actions={actions} />
        ) : (
          <HeaderBar
            title={title}
            sub={sub ?? school}
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/home')
            }
            actions={actions.slice(0, 1)}
          />
        )
      }
      dock={dock}
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      {tab && !hideTitle ? (
        <PageTitle title={title} sub={sub} greet={greet} accent={accent} />
      ) : null}
      {children}
    </Page>
  );
}

/** "Good morning" / "Good afternoon" / "Good evening" by the device clock. */
export function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export const todayLong = () =>
  new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
