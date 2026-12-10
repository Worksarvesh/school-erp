import { mockExamTimetable } from '@/mock/exams';
import { examReminders, REMINDER_DAYS } from './examReminders';

describe('examReminders', () => {
  const today = new Date(2026, 11, 10, 15, 30);

  it('reminds from 7 days before until the day before, never on exam day', () => {
    const slots = mockExamTimetable(today);
    const reminders = examReminders(today);
    expect(reminders.length).toBeGreaterThan(0);
    for (const r of reminders) {
      expect(r.daysLeft).toBeGreaterThanOrEqual(1);
      expect(r.daysLeft).toBeLessThanOrEqual(REMINDER_DAYS);
    }
    const dayMs = 24 * 60 * 60 * 1000;
    const startOfToday = new Date(2026, 11, 10).getTime();
    const dueToday = slots.filter((s) => s.date.getTime() === startOfToday);
    for (const s of dueToday) {
      expect(reminders.find((r) => r.id.includes(s.id))).toBeUndefined();
    }
    const farAway = slots.filter((s) => s.date.getTime() - startOfToday > REMINDER_DAYS * dayMs);
    for (const s of farAway) {
      expect(reminders.find((r) => r.id.includes(s.id))).toBeUndefined();
    }
  });

  it('puts the days left in the id, so each day brings a new unread reminder', () => {
    for (const r of examReminders(today)) {
      expect(r.id.endsWith(`-${r.daysLeft}`)).toBe(true);
    }
  });
});
