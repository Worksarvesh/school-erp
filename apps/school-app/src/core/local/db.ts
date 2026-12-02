import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { getJson, setJson } from '@/core/storage/kv';
import type { StaffRole } from '@/state/session';
import type { Approval, ApprovalType, AppNotification, Person, SchoolDb } from './types';
import { baseSeed } from './seed';

/**
 * The on-device data service. One SchoolDb per school, loaded when that school becomes active and
 * saved after every change. Screens read with `useDb(selector)` and write with `update()`.
 * Swapping a module to the API later means replacing its functions here, not its screens.
 */
interface DbState {
  schoolId: string | null;
  db: SchoolDb | null;
  load: (schoolId: string, schoolName: string) => Promise<void>;
  update: (fn: (db: SchoolDb) => void) => void;
  reset: () => Promise<void>;
}

const keyOf = (schoolId: string) => `school_app_db_${schoolId}`;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

export const useDbStore = create<DbState>((set, get) => ({
  schoolId: null,
  db: null,

  load: async (schoolId, schoolName) => {
    if (get().schoolId === schoolId && get().db) return;
    set({ schoolId, db: null });
    const stored = await getJson<SchoolDb>(keyOf(schoolId));
    const db = stored?.version === 1 ? stored : baseSeed(schoolName);
    if (get().schoolId !== schoolId) return; // switched again while loading
    set({ db });
    if (!stored) void setJson(keyOf(schoolId), db);
  },

  update: (fn) => {
    const { db, schoolId } = get();
    if (!db || !schoolId) return;
    const next = JSON.parse(JSON.stringify(db)) as SchoolDb;
    fn(next);
    set({ db: next });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void setJson(keyOf(schoolId), get().db), 250);
  },

  /** Removes this school's on-device data and starts again from the demo data. */
  reset: async () => {
    const { schoolId, db } = get();
    if (!schoolId || !db) return;
    const fresh = baseSeed(db.branding.displayName);
    set({ db: fresh });
    await setJson(keyOf(schoolId), fresh);
  },
}));

/**
 * Read part of the active school's data. Returns undefined until it is loaded. Results are
 * compared shallowly, so selectors may filter or sort (a new array with the same items is the
 * same answer and does not re-render).
 */
export function useDb<T>(select: (db: SchoolDb) => T): T | undefined {
  return useDbStore(useShallow((s) => (s.db ? select(s.db) : undefined)));
}

export const update = (fn: (db: SchoolDb) => void) => useDbStore.getState().update(fn);
export const getDb = () => useDbStore.getState().db;

// Helpers ----------------------------------------------------------------------------------------

export const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

export const nowIso = () => new Date().toISOString();

/** '2026-12-02T09:42:00Z' -> 'Today, 3:12 pm' / '2 Dec, 9:42 am' */
export function when(isoString: string): string {
  const d = new Date(isoString);
  const t = d
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase();
  const today = new Date();
  const y = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return `Today, ${t}`;
  if (d.toDateString() === y.toDateString()) return `Yesterday, ${t}`;
  return `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })}, ${t}`;
}

export function notify(
  db: SchoolDb,
  n: Omit<AppNotification, 'id' | 'at' | 'readBy'> & { at?: string },
): void {
  db.notifications.unshift({ id: uid('N'), at: n.at ?? nowIso(), readBy: [], ...n });
  db.notifications = db.notifications.slice(0, 200);
}

export const APPROVAL_LABELS: Record<ApprovalType, string> = {
  teacher_addition: 'Teacher addition',
  teacher_update: 'Teacher details change',
  teacher_assignment_change: 'Teacher assignment change',
  timetable_publication: 'Timetable publication',
  results_publication: 'Results publication',
  staff_leave: 'Staff leave',
  academic_year_change: 'Academic year change',
  holiday: 'Holiday',
  fee_structure: 'Fee structure',
  room_swap: 'Room swap',
  period_change: 'Period change',
};

/** Who decides each type: academic year changes are Principal only; the rest Principal or VP. */
export const DECIDERS: Record<ApprovalType, StaffRole[]> = {
  academic_year_change: ['principal'],
  teacher_addition: ['principal', 'vice_principal'],
  teacher_update: ['principal', 'vice_principal'],
  teacher_assignment_change: ['principal', 'vice_principal'],
  timetable_publication: ['principal', 'vice_principal'],
  results_publication: ['principal', 'vice_principal'],
  staff_leave: ['principal', 'vice_principal'],
  holiday: ['principal', 'vice_principal'],
  fee_structure: ['principal'],
  room_swap: ['principal', 'vice_principal'],
  period_change: ['principal', 'vice_principal'],
};

/** Files an approval request and tells the people who can decide it. Returns its id. */
export function requestApproval(
  db: SchoolDb,
  a: Omit<Approval, 'id' | 'status' | 'requestedAt'>,
): string {
  const id = `APR-${new Date().getFullYear()}-${String(db.approvals.length + 401).padStart(4, '0')}`;
  db.approvals.unshift({ ...a, id, status: 'pending', requestedAt: nowIso() });
  notify(db, {
    roles: DECIDERS[a.type],
    title: `New request: ${APPROVAL_LABELS[a.type]}`,
    desc: `${a.requestedBy.name}, ${a.scope}`,
    icon: 'chk',
    link: `/approvals/${id}`,
  });
  return id;
}

/**
 * Approves or rejects, and applies the decision to the record it is about. The requester is
 * notified either way.
 */
export function decideApproval(
  db: SchoolDb,
  id: string,
  status: 'approved' | 'rejected',
  by: Person,
  comment?: string,
): void {
  const a = db.approvals.find((x) => x.id === id);
  if (!a || a.status !== 'pending') return;
  a.status = status;
  a.decidedBy = by;
  a.decidedAt = nowIso();
  a.comment = comment?.trim() || undefined;
  const ok = status === 'approved';
  const ref = a.ref;
  if (ref?.kind === 'holiday') {
    const h = db.holidays.find((x) => x.id === ref.id);
    if (h) h.status = status;
  } else if (ref?.kind === 'leave') {
    const l = db.leaves.find((x) => x.id === ref.id);
    if (l) {
      l.status = status;
      if (ok) {
        const bal = db.leaveBalance[l.staffId];
        const days = daysBetween(l.from, l.to);
        if (bal && l.type !== 'Half day') bal[l.type] = Math.max(0, (bal[l.type] ?? 0) - days);
      }
    }
  } else if (ref?.kind === 'fees') {
    const f = db.fees.find((x) => x.id === ref.id);
    if (f) f.status = status;
  } else if (ref?.kind === 'timetable') {
    db.ttStatus[ref.id] = ok ? 'published' : 'draft';
  } else if (ref?.kind === 'exam') {
    const e = db.exams.find((x) => x.id === ref.id);
    if (e) e.status = ok ? 'published' : 'marks_open';
  } else if (ref?.kind === 'room_swap' && ok) {
    // ref.id = sectionId|day|period|room
    const [sectionId, day, period, room] = ref.id.split('|');
    const slot = sectionId && day && period ? db.timetable[sectionId]?.[day]?.[period] : undefined;
    if (slot && room) slot.room = room;
  }
  notify(db, {
    roles: ['school_admin', 'teacher', 'non_teaching_staff', 'vice_principal', 'principal'],
    userId: a.requestedBy.userId,
    title: `${APPROVAL_LABELS[a.type]} ${ok ? 'approved' : 'rejected'}`,
    desc: `${a.scope} · by ${by.name}${a.comment ? `: “${a.comment}”` : ''}`,
    icon: ok ? 'ok' : 'no',
    link: `/approvals/${a.id}`,
  });
}

export function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00`);
  const b = new Date(`${to}T00:00:00`);
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1);
}

/** Notifications visible to this user in this role, newest first. */
export function visibleNotifications(
  db: SchoolDb,
  role: StaffRole,
  userId: string,
): AppNotification[] {
  return db.notifications.filter(
    (n) => n.roles.includes(role) && (!n.userId || n.userId === userId),
  );
}
