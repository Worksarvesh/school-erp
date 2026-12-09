import type { HomeworkDto, NoticeDto } from '@school-erp/api-client';
import { apiClient } from '@school-erp/mobile-core';
import { MockStudentServices } from '@/core/mocks/mock-services';
import type { DayStatusOf } from '@/features/attendance/stats';
import { mockDayStatus } from '@/mock/attendance';
import { gradeFor, mockExamResults, type ExamResultKind, type MockExamResult } from '@/mock/exams';
import { mockTimetable, type TimetableSlot } from '@/mock/timetable';
import { isLive, myHomework, studentSchoolPath } from './live';

/**
 * Data for Notices, Homework, Attendance, Time Table and Results. With EXPO_PUBLIC_API_URL: the
 * signed-in student's own data from the school's server (docs/api/student-app-data.md), in the
 * shapes the screens already use. Without it: the sample data, exactly as before.
 */

interface ApiNotice {
  id: string;
  title: string;
  body: string | null;
  category: string;
  important: boolean;
  publishOn: string;
}

interface ApiTimetable {
  config: { startsAt: string; periodMinutes: number; breakAfter: number; breakMinutes: number };
  slots: {
    day: number;
    periodNo: number;
    from: string;
    to: string;
    subjectName: string;
    teacherName: string;
  }[];
}

interface ApiAttendance {
  from?: string;
  days: { date: string; status: 'present' | 'absent' }[];
  holidays: { startsOn: string; endsOn: string }[];
}

interface ApiResult {
  id: string;
  name: string;
  maxMarks: number;
  passMarks: number;
  subjects: { subjectName: string; marks: number | null; absent: boolean }[];
}

const get = async <T>(path: string) =>
  (await apiClient.get<T>(`${await studentSchoolPath()}${path}`)).data;

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h! * 60 + m!;
};

const toNotice = (n: ApiNotice): NoticeDto => ({
  id: n.id,
  title: n.title,
  content: n.body ?? '',
  category: n.category as NoticeDto['category'],
  publishedAt: n.publishOn,
  authorName: '',
  isImportant: n.important,
});

async function liveHomework(): Promise<HomeworkDto[]> {
  return (await myHomework()).map((h) => ({
    id: h.id,
    subjectName: h.subjectName,
    title: h.title,
    description: h.details ?? '',
    assignedDate: h.assignedOn,
    dueDate: h.dueDate,
    status: h.done || h.markedDoneOn ? 'completed' : 'pending',
    teacherName: '',
  }));
}

/** API periods (day 0 = Monday) -> the screen's slots by JS weekday, with the break in place. */
export function toTimetable({ config, slots }: ApiTimetable): Record<number, TimetableSlot[]> {
  const byDay: Record<number, TimetableSlot[]> = {};
  const breakStart = minutes(config.startsAt) + config.breakAfter * config.periodMinutes;
  const sorted = [...slots].sort((a, b) => a.day - b.day || a.periodNo - b.periodNo);
  for (const s of sorted) {
    const day = (byDay[s.day + 1] ??= []);
    const afterBreak = config.breakAfter > 0 && s.periodNo > config.breakAfter;
    if (afterBreak && !day.some((x) => x.kind === 'break')) {
      day.push({
        id: `break-${s.day}`,
        kind: 'break',
        start: breakStart,
        end: breakStart + config.breakMinutes,
        title: 'Break',
        variant: 'lunch',
        place: '',
      });
    }
    day.push({
      id: `${s.day}-${s.periodNo}`,
      kind: 'class',
      start: minutes(s.from),
      end: minutes(s.to),
      subject: s.subjectName,
      teacher: s.teacherName,
      room: '',
    });
  }
  return byDay;
}

/** The student's marked days and holidays as a day-status function (null: nothing recorded). */
export function toDayStatus({ from, days, holidays }: ApiAttendance): DayStatusOf {
  const marks = new Map(days.map((d) => [d.date, d.status]));
  return (date, today = new Date()) => {
    const k = ymd(date);
    if (k > ymd(today) || (from && k < from)) return null;
    const mark = marks.get(k);
    if (mark) return mark;
    if (date.getDay() === 0 || holidays.some((h) => h.startsOn <= k && k <= h.endsOn)) {
      return 'holiday';
    }
    return null;
  };
}

/** The Result tab of an exam, from its name. */
export function kindOf(name: string): ExamResultKind {
  if (/mid/i.test(name)) return 'mid_term';
  // shortcut: exams have no type yet, so the name decides; upgrade when exams get a type.
  if (/unit|test|weekly|monthly/i.test(name)) return 'unit_test';
  return 'end_sem';
}

export function toResult(r: ApiResult, academicYear: string): MockExamResult {
  const subjects = r.subjects.map((s) => ({
    subject: s.subjectName,
    maxMarks: r.maxMarks,
    obtained: s.marks ?? 0,
    grade: s.absent ? 'AB' : gradeFor(s.marks ?? 0, r.maxMarks),
  }));
  const total = subjects.reduce((n, s) => n + s.obtained, 0);
  return {
    id: r.id,
    kind: kindOf(r.name),
    title: r.name,
    academicYear,
    overallGrade: gradeFor(total, r.maxMarks * subjects.length || 1),
    passed: r.subjects.every((s) => !s.absent && (s.marks ?? 0) >= r.passMarks),
    remark: '',
    subjects,
  };
}

export const StudentData = {
  notices: (): Promise<NoticeDto[]> =>
    isLive
      ? get<{ items: ApiNotice[] }>('/notices').then((r) => r.items.map(toNotice))
      : MockStudentServices.getNotices(),

  notice: async (id: string): Promise<NoticeDto | null> =>
    isLive
      ? ((await StudentData.notices()).find((n) => n.id === id) ?? null)
      : MockStudentServices.getNoticeDetail(id),

  homework: (): Promise<HomeworkDto[]> =>
    isLive ? liveHomework() : MockStudentServices.getHomeworkList(),

  homeworkDetail: async (id: string): Promise<HomeworkDto | null> =>
    isLive
      ? ((await liveHomework()).find((h) => h.id === id) ?? null)
      : MockStudentServices.getHomeworkDetail(id),

  /** The student's own "done"; the teacher's tick and marks stay the teacher's. */
  markHomeworkDone: async (id: string): Promise<void> => {
    if (!isLive) return MockStudentServices.markHomeworkDone(id);
    await apiClient.post(`${await studentSchoolPath()}/homework/${id}/done`);
  },

  timetable: async (): Promise<Record<number, TimetableSlot[]>> =>
    isLive ? toTimetable(await get<ApiTimetable>('/timetable/mine')) : mockTimetable,

  dayStatus: async (): Promise<DayStatusOf> =>
    isLive ? toDayStatus(await get<ApiAttendance>('/attendance/my')) : mockDayStatus,

  /** Published results only; `academicYear` labels each one (the student's enrollment year). */
  results: async (academicYear: string): Promise<readonly MockExamResult[]> =>
    isLive
      ? (await get<{ items: ApiResult[] }>('/exams/my-results')).items.map((r) =>
          toResult(r, academicYear),
        )
      : mockExamResults,
};
