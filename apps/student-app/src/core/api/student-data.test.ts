/// <reference types="jest" />
import type * as StudentDataModule from './student-data';
import { mockDayStatus } from '@/mock/attendance';
import { mockExamResults } from '@/mock/exams';
import { mockTimetable } from '@/mock/timetable';
import { StudentData, kindOf, toDayStatus, toResult, toTimetable } from './student-data';

const SCHOOL = '0192f0c9-0000-7000-8000-00000000000a';

describe('sample-data mode (no EXPO_PUBLIC_API_URL)', () => {
  it('answers with the sample data, as before', async () => {
    expect(await StudentData.timetable()).toBe(mockTimetable);
    expect(await StudentData.dayStatus()).toBe(mockDayStatus);
    expect(await StudentData.results('2026 - 2027')).toBe(mockExamResults);
    expect((await StudentData.notices()).length).toBeGreaterThan(0);
    expect((await StudentData.homework()).length).toBeGreaterThan(0);
  });
});

describe('live mode (EXPO_PUBLIC_API_URL set)', () => {
  const routes: Record<string, unknown> = {
    '/v1/me': { schools: [{ schoolId: SCHOOL, roles: ['student'] }] },
    [`/v1/schools/${SCHOOL}/notices`]: {
      items: [
        {
          id: 'n1',
          title: 'Sports day',
          body: null,
          category: 'event',
          important: true,
          publishOn: '2026-12-09',
        },
      ],
    },
    [`/v1/schools/${SCHOOL}/homework/mine`]: {
      items: [
        {
          id: 'h1',
          title: 'Ex 1',
          details: null,
          subjectName: 'Maths',
          assignedOn: '2026-12-08',
          dueDate: '2026-12-10',
          maxMarks: null,
          done: false,
          doneOn: null,
          marks: null,
          markedDoneOn: null,
        },
        {
          id: 'h2',
          title: 'Ex 2',
          details: 'p. 4',
          subjectName: 'Maths',
          assignedOn: '2026-12-08',
          dueDate: '2026-12-10',
          maxMarks: null,
          done: false,
          doneOn: null,
          marks: null,
          markedDoneOn: '2026-12-09',
        },
      ],
    },
    [`/v1/schools/${SCHOOL}/exams/my-results`]: {
      items: [
        {
          id: 'e1',
          name: 'Mid Term',
          maxMarks: 50,
          passMarks: 17,
          subjects: [{ subjectName: 'Maths', marks: 41, absent: false }],
        },
      ],
    },
  };
  let data: typeof StudentDataModule.StudentData;
  let post: jest.Mock;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
    jest.isolateModules(() => {
      const mocked = jest.requireMock('@school-erp/mobile-core') as {
        apiClient: Record<string, unknown>;
      };
      post = jest.fn(async () => ({ data: {} }));
      mocked.apiClient.get = jest.fn(async (path: string) => {
        if (!(path in routes)) throw new Error(`unexpected ${path}`);
        return { data: routes[path] };
      });
      mocked.apiClient.post = post;
      data = (jest.requireActual('./student-data') as typeof StudentDataModule).StudentData;
    });
  });
  afterEach(() => {
    delete process.env.EXPO_PUBLIC_API_URL;
  });

  it("reads the student's own school's notices", async () => {
    expect(await data.notices()).toEqual([
      {
        id: 'n1',
        title: 'Sports day',
        content: '',
        category: 'event',
        publishedAt: '2026-12-09',
        authorName: '',
        isImportant: true,
      },
    ]);
    expect(await data.notice('missing')).toBeNull();
  });

  it('homework the student marked done shows as completed; marking posts to the API', async () => {
    const list = await data.homework();
    expect(list.map((h) => [h.id, h.status])).toEqual([
      ['h1', 'pending'],
      ['h2', 'completed'],
    ]);
    await data.markHomeworkDone('h1');
    expect(post).toHaveBeenCalledWith(`/v1/schools/${SCHOOL}/homework/h1/done`);
  });

  it('only published results come back, labelled with the year', async () => {
    const [r] = await data.results('2026-27');
    expect(r).toMatchObject({ id: 'e1', kind: 'mid_term', academicYear: '2026-27', passed: true });
  });
});

describe('mapping API answers to the screens', () => {
  it('timetable: by JS weekday, with the break after its period', () => {
    const week = toTimetable({
      config: { startsAt: '08:00', periodMinutes: 45, breakAfter: 1, breakMinutes: 30 },
      slots: [
        {
          day: 0,
          periodNo: 2,
          from: '09:15',
          to: '10:00',
          subjectName: 'Science',
          teacherName: 'B',
        },
        { day: 0, periodNo: 1, from: '08:00', to: '08:45', subjectName: 'Maths', teacherName: 'A' },
      ],
    });
    expect(Object.keys(week)).toEqual(['1']);
    expect(week[1]!.map((s) => [s.kind, s.start, s.end])).toEqual([
      ['class', 480, 525],
      ['break', 525, 555],
      ['class', 555, 600],
    ]);
  });

  it('attendance: marked days, Sundays and holidays; nothing in the future', () => {
    const status = toDayStatus({
      from: '2026-04-01',
      days: [
        { date: '2026-12-07', status: 'absent' },
        { date: '2026-12-08', status: 'present' },
      ],
      holidays: [{ startsOn: '2026-12-09', endsOn: '2026-12-09' }],
    });
    const today = new Date(2026, 11, 10);
    expect(status(new Date(2026, 11, 7), today)).toBe('absent');
    expect(status(new Date(2026, 11, 8), today)).toBe('present');
    expect(status(new Date(2026, 11, 9), today)).toBe('holiday');
    expect(status(new Date(2026, 11, 6), today)).toBe('holiday'); // Sunday
    expect(status(new Date(2026, 11, 10), today)).toBeNull(); // not marked yet
    expect(status(new Date(2026, 11, 11), today)).toBeNull(); // future
    expect(status(new Date(2026, 2, 2), today)).toBeNull(); // before the year
  });

  it('results: absent is AB and fails; the name picks the tab', () => {
    const r = toResult(
      {
        id: 'e',
        name: 'Unit Test 1',
        maxMarks: 20,
        passMarks: 7,
        subjects: [
          { subjectName: 'Maths', marks: 18, absent: false },
          { subjectName: 'Science', marks: null, absent: true },
        ],
      },
      '2026-27',
    );
    expect(r.kind).toBe('unit_test');
    expect(r.passed).toBe(false);
    expect(r.subjects.map((s) => [s.obtained, s.grade])).toEqual([
      [18, 'A+'],
      [0, 'AB'],
    ]);
    expect(kindOf('Annual Exam')).toBe('end_sem');
  });
});
