/**
 * On-device data for modules whose API is not built yet (see docs/ROADMAP.md, section 5).
 * Records point at real API records by id (sections, subjects, staff, students), so switching
 * a module to the API later keeps the same shapes. One SchoolDb per school, saved on the device.
 */
import type { StaffRole } from '@/state/session';

export type ApprovalType =
  | 'teacher_addition'
  | 'teacher_update'
  | 'teacher_assignment_change'
  | 'timetable_publication'
  | 'results_publication'
  | 'staff_leave'
  | 'academic_year_change'
  | 'holiday'
  | 'fee_structure'
  | 'room_swap'
  | 'period_change';

export type Decision = 'pending' | 'approved' | 'rejected';

export interface Person {
  name: string;
  role: string;
  userId?: string;
}

export interface Approval {
  id: string;
  type: ApprovalType;
  title: string;
  detail: string;
  scope: string;
  requestedBy: Person;
  requestedAt: string;
  status: Decision;
  decidedBy?: Person;
  decidedAt?: string;
  comment?: string;
  /** The record this approval decides (holiday, leave, fee structure, timetable section…). */
  ref?: { kind: string; id: string };
}

export type Audience = 'all' | 'students' | 'parents' | 'staff' | 'teachers';

export interface Notice {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  important: boolean;
  publishedAt: string;
  by: Person;
}

export type HolidayType = 'Public holiday' | 'School holiday' | 'Vacation' | 'Exam break';

export interface Holiday {
  id: string;
  name: string;
  type: HolidayType;
  appliesTo: 'Whole school' | 'Students only' | 'Staff only';
  from: string;
  to?: string;
  description?: string;
  status: Decision;
  approvalId?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  kind: 'event' | 'exam' | 'meeting';
}

export type Mark = 'P' | 'A' | 'L';

export interface AttendanceSheet {
  marks: Record<string, Mark>;
  by: string;
  at: string;
}

export interface StaffDay {
  in?: string;
  out?: string;
  status: 'present' | 'absent' | 'leave' | 'half_day';
}

export interface Homework {
  id: string;
  sectionId: string;
  subjectId: string;
  title: string;
  details: string;
  assignedOn: string;
  dueOn: string;
  by: Person & { staffId?: string };
}

export interface StudentMessage {
  id: string;
  /** 'school' = every student; otherwise one section. One-way: students can only read. */
  audience: { kind: 'school' } | { kind: 'section'; sectionId: string };
  text: string;
  by: Person;
  at: string;
}

export interface Slot {
  subjectId: string;
  teacherId: string;
  room: string;
}

/** timetable[sectionId][day 1-7][period 1-n] */
export type Timetable = Record<string, Record<string, Record<string, Slot>>>;

export interface ExamPaper {
  subjectId: string;
  date: string;
  maxMarks: number;
}

export interface Exam {
  id: string;
  name: string;
  kind: 'unit_test' | 'term';
  grades: number[];
  papers: ExamPaper[];
  status: 'draft' | 'scheduled' | 'marks_open' | 'results_pending' | 'published';
  marksDueOn?: string;
  approvalId?: string;
}

/** marks[examId][sectionId][subjectId] */
export interface MarkSheet {
  values: Record<string, number | null>;
  submittedBy?: string;
  submittedAt?: string;
}
export type Marks = Record<string, Record<string, Record<string, MarkSheet>>>;

export type LeaveType = 'Casual leave' | 'Sick leave' | 'Earned leave' | 'Half day';

export interface LeaveRequest {
  id: string;
  staffId: string;
  name: string;
  role: string;
  type: LeaveType;
  from: string;
  to: string;
  reason: string;
  status: Decision;
  approvalId?: string;
  appliedAt: string;
}

export interface Substitution {
  id: string;
  date: string;
  sectionId: string;
  period: number;
  subjectId: string;
  absentTeacherId: string;
  substituteId?: string;
  reason: string;
  requestedBy?: string;
  status: 'open' | 'assigned';
}

export interface Task {
  id: string;
  title: string;
  detail: string;
  assigneeId: string;
  assigneeName: string;
  due: string;
  priority: 'high' | 'normal' | 'low';
  status: 'open' | 'in_progress' | 'done';
  updates: { at: string; text: string; by: string }[];
  createdBy: string;
}

export interface Asset {
  id: string;
  name: string;
  tag: string;
  category: string;
  location: string;
  quantity: number;
  condition: 'good' | 'needs_repair' | 'damaged';
  custodianId?: string;
  lastChecked?: string;
}

export interface DamageReport {
  id: string;
  assetId: string;
  text: string;
  severity: 'minor' | 'major';
  at: string;
  by: string;
  status: 'open' | 'resolved';
}

export interface FeeStructure {
  id: string;
  grades: number[];
  term: string;
  /** Amounts in paise (integer), never floats. */
  items: { name: string; paise: number }[];
  status: Decision;
  approvalId?: string;
  updatedAt: string;
}

export interface SyllabusDoc {
  id: string;
  grade: number;
  subjectId: string;
  title: string;
  chapters: { name: string; done: boolean }[];
  updatedAt: string;
}

export interface LessonPlan {
  id: string;
  staffId: string;
  sectionId: string;
  subjectId: string;
  chapter: string;
  objectives: string;
  week: string;
  status: 'planned' | 'in_progress' | 'done';
}

export interface AppNotification {
  id: string;
  roles: StaffRole[];
  /** Only this user, when set. */
  userId?: string;
  title: string;
  desc: string;
  at: string;
  icon: string;
  readBy: string[];
  link?: string;
}

export interface Branding {
  displayName: string;
  motto: string;
  mono: string;
}

export interface SchoolDb {
  version: 1;
  seeded: { base: boolean; api: boolean; students: boolean };
  approvals: Approval[];
  notices: Notice[];
  holidays: Holiday[];
  events: CalendarEvent[];
  /** attendance[sectionId][date] */
  attendance: Record<string, Record<string, AttendanceSheet>>;
  /** staffDays[date][staffId] */
  staffDays: Record<string, Record<string, StaffDay>>;
  homework: Homework[];
  messages: StudentMessage[];
  timetable: Timetable;
  ttStatus: Record<string, 'draft' | 'pending' | 'published'>;
  rooms: Record<string, string>;
  classTeachers: Record<string, string>;
  exams: Exam[];
  marks: Marks;
  leaves: LeaveRequest[];
  substitutions: Substitution[];
  tasks: Task[];
  assets: Asset[];
  damage: DamageReport[];
  fees: FeeStructure[];
  syllabus: SyllabusDoc[];
  lessonPlans: LessonPlan[];
  notifications: AppNotification[];
  branding: Branding;
  leaveBalance: Record<string, Record<LeaveType, number>>;
}
