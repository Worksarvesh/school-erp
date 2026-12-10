import { MOCK_EXAM_GROUPS, mockExamTimetable } from '@/mock/exams';

/** Reminders start this many days before a paper and stop the day before it (none on exam day). */
export const REMINDER_DAYS = 7;

export interface ExamReminder {
  /** Changes every day, so each day's reminder shows as new again. */
  id: string;
  subject: string;
  exam: string;
  /** Whole calendar days until the paper: REMINDER_DAYS down to 1. */
  daysLeft: number;
  /** Morning of today; the reminder "arrives" then. */
  createdAt: string;
}

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * One reminder per paper that is 1 to 7 days away, newest wording each day ("in 5 days", then
 * "in 4 days"...). On the 7th, if the paper is on the 7th, the last reminder is on the 6th.
 * MOCK: computed on the device from the mock exam timetable until the notifications backend
 * exists (then the server sends these as in-app and push notifications).
 */
export function examReminders(today: Date = new Date()): ExamReminder[] {
  const todayStart = startOfDay(today);
  const morning = new Date(todayStart + 8 * 60 * 60 * 1000).toISOString();
  return mockExamTimetable(today)
    .map((slot) => ({ slot, daysLeft: Math.round((startOfDay(slot.date) - todayStart) / DAY) }))
    .filter(({ daysLeft }) => daysLeft >= 1 && daysLeft <= REMINDER_DAYS)
    .sort((a, b) => a.slot.date.getTime() - b.slot.date.getTime())
    .map(({ slot, daysLeft }) => ({
      id: `exam-reminder-${slot.id}-${daysLeft}`,
      subject: slot.subject,
      exam: MOCK_EXAM_GROUPS.find((g) => g.id === slot.group)?.title ?? slot.kind,
      daysLeft,
      createdAt: morning,
    }));
}
