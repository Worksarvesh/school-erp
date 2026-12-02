import type { IconName } from '@/ui';

/**
 * Which set of tabs a member sees, decided by permissions (never by role name). The five
 * workspaces match the prototype's consoles.
 */
export type Workspace = 'principal' | 'vp' | 'admin' | 'teacher' | 'staff';

export function workspaceOf(permissions: readonly string[]): Workspace {
  const has = (k: string) => permissions.includes(k);
  if (has('staff.leadership.manage')) return 'principal';
  if (has('staff.manage')) return 'admin';
  if (has('approvals.decide')) return 'vp';
  if (has('attendance.mark')) return 'teacher';
  return 'staff';
}

export type TabName =
  | 'home'
  | 'people'
  | 'approvals'
  | 'notices'
  | 'classes'
  | 'cover'
  | 'timetable'
  | 'results'
  | 'attendance'
  | 'homework'
  | 'messages'
  | 'tasks'
  | 'assets'
  | 'leave'
  | 'more';

export const ALL_TABS: TabName[] = [
  'home',
  'people',
  'approvals',
  'notices',
  'classes',
  'cover',
  'timetable',
  'results',
  'attendance',
  'homework',
  'messages',
  'tasks',
  'assets',
  'leave',
  'more',
];

export interface TabDef {
  name: TabName;
  title: string;
  icon: IconName;
}

export const WORKSPACE_TABS: Record<Workspace, TabDef[]> = {
  principal: [
    { name: 'home', title: 'Home', icon: 'home' },
    { name: 'people', title: 'People', icon: 'users' },
    { name: 'approvals', title: 'Approvals', icon: 'chk' },
    { name: 'notices', title: 'Notices', icon: 'mega' },
    { name: 'more', title: 'More', icon: 'grid' },
  ],
  vp: [
    { name: 'home', title: 'Today', icon: 'home' },
    { name: 'approvals', title: 'Approvals', icon: 'chk' },
    { name: 'classes', title: 'Classes', icon: 'layers' },
    { name: 'cover', title: 'Cover', icon: 'swap' },
    { name: 'more', title: 'More', icon: 'grid' },
  ],
  admin: [
    { name: 'home', title: 'Home', icon: 'home' },
    { name: 'people', title: 'People', icon: 'users' },
    { name: 'timetable', title: 'Timetable', icon: 'cal' },
    { name: 'results', title: 'Results', icon: 'chart' },
    { name: 'more', title: 'More', icon: 'grid' },
  ],
  teacher: [
    { name: 'home', title: 'Today', icon: 'home' },
    { name: 'attendance', title: 'Attendance', icon: 'chk' },
    { name: 'homework', title: 'Homework', icon: 'book' },
    { name: 'messages', title: 'Messages', icon: 'msg' },
    { name: 'more', title: 'More', icon: 'grid' },
  ],
  staff: [
    { name: 'home', title: 'Today', icon: 'home' },
    { name: 'tasks', title: 'Tasks', icon: 'list' },
    { name: 'assets', title: 'Assets', icon: 'box' },
    { name: 'leave', title: 'Leave', icon: 'clock' },
    { name: 'more', title: 'More', icon: 'grid' },
  ],
};

export const CONSOLE_LABEL: Record<Workspace, string> = {
  principal: 'Principal’s console',
  vp: 'Vice Principal’s console',
  admin: 'Admin console',
  teacher: 'Teacher',
  staff: 'Non-teaching staff',
};
