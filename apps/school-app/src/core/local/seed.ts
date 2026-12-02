import type { DirectoryStaff, Section, Student, Subject, Timings } from '@/core/api/types';
import type { Approval, LeaveType, Mark, SchoolDb, Slot } from './types';

/**
 * Demo data for the on-device modules. Dates are relative to today so the demo always looks
 * current. `baseSeed` needs nothing from the API; `apiSeed` runs once the school's sections,
 * subjects, staff and students are loaded, and ties attendance, timetable, marks, homework,
 * leave and tasks to those real records.
 */

const DAY = 86_400_000;
export const isoDay = (offset = 0, from = new Date()) => {
  const d = new Date(from.getTime() + offset * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const at = (offsetDays: number, hh: number, mm = 0) => {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
};

/** Small deterministic random generator, so a school's demo data is the same on every device. */
function rng(seedText: string) {
  let a = 0;
  for (let i = 0; i < seedText.length; i++) a = (a * 31 + seedText.charCodeAt(i)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ADMIN: Approval['requestedBy'] = { name: 'School office', role: 'Admin' };

export function baseSeed(schoolName: string): SchoolDb {
  const mono =
    schoolName
      .replace(/\(.*?\)/g, '')
      .split(/\s+/)
      .filter((w) => /^[A-Z]/.test(w))
      .slice(0, 2)
      .map((w) => w[0])
      .join('') || 'SC';
  const db: SchoolDb = {
    version: 1,
    seeded: { base: true, api: false, students: false },
    approvals: [],
    notices: [
      {
        id: 'NT-1',
        title: `Inter-school sports meet on ${fmt(isoDay(2))}`,
        body: 'Students from classes 6 to 10 report to the ground by 8 am in sports uniform. Parents are welcome to watch the finals from 11 am.',
        audience: 'students',
        important: true,
        publishedAt: at(0, 8, 30),
        by: { name: 'Principal', role: 'Principal' },
      },
      {
        id: 'NT-2',
        title: `Winter uniform from ${fmt(isoDay(6))}`,
        body: 'All students wear the winter uniform (navy sweater, grey trousers or skirt) from Monday. Blazers are optional.',
        audience: 'all',
        important: false,
        publishedAt: at(-5, 11),
        by: { name: 'School office', role: 'Admin' },
      },
      {
        id: 'NT-3',
        title: 'Annual day rehearsals begin next week',
        body: 'Class teachers share the list of participating students by Friday. Rehearsals run in period 7 in the assembly hall.',
        audience: 'teachers',
        important: false,
        publishedAt: at(-8, 10),
        by: { name: 'Vice Principal', role: 'Vice Principal' },
      },
    ],
    holidays: [
      {
        id: 'HL-1',
        name: 'Christmas',
        type: 'Public holiday',
        appliesTo: 'Whole school',
        from: nextDate(12, 25),
        status: 'approved',
      },
      {
        id: 'HL-2',
        name: 'Winter vacation',
        type: 'Vacation',
        appliesTo: 'Students only',
        from: nextDate(12, 28),
        to: nextDate(1, 2, nextDate(12, 28)),
        status: 'approved',
      },
      {
        id: 'HL-3',
        name: 'Republic Day',
        type: 'Public holiday',
        appliesTo: 'Whole school',
        from: nextDate(1, 26),
        status: 'approved',
      },
      {
        id: 'HL-4',
        name: 'Founders’ day',
        type: 'School holiday',
        appliesTo: 'Whole school',
        from: isoDay(18),
        description: 'School closed; staff attend the morning function.',
        status: 'pending',
        approvalId: 'APR-0390',
      },
    ],
    events: [
      { id: 'EV-1', title: 'Inter-school sports meet', date: isoDay(2), kind: 'event' },
      {
        id: 'EV-2',
        title: 'Parent-teacher meeting, classes 6-10',
        date: isoDay(9),
        kind: 'meeting',
      },
      { id: 'EV-3', title: 'Unit Test 3 begins', date: isoDay(5), kind: 'exam' },
      { id: 'EV-4', title: 'Science exhibition', date: isoDay(14), kind: 'event' },
    ],
    attendance: {},
    staffDays: {},
    homework: [],
    messages: [],
    timetable: {},
    ttStatus: {},
    rooms: {},
    classTeachers: {},
    exams: [],
    marks: {},
    leaves: [],
    substitutions: [],
    tasks: [],
    assets: [
      {
        id: 'AS-1',
        name: 'Compound microscope',
        tag: 'LAB-MIC-01',
        category: 'Science lab',
        location: 'Lab 1',
        quantity: 12,
        condition: 'good',
        lastChecked: isoDay(-6),
      },
      {
        id: 'AS-2',
        name: 'Bunsen burner',
        tag: 'LAB-BUN-01',
        category: 'Science lab',
        location: 'Lab 1',
        quantity: 20,
        condition: 'good',
        lastChecked: isoDay(-6),
      },
      {
        id: 'AS-3',
        name: 'Digital weighing scale',
        tag: 'LAB-SCL-02',
        category: 'Science lab',
        location: 'Lab 2',
        quantity: 4,
        condition: 'needs_repair',
        lastChecked: isoDay(-2),
      },
      {
        id: 'AS-4',
        name: 'Projector, Epson',
        tag: 'AV-PRJ-03',
        category: 'Audio-visual',
        location: 'R-204',
        quantity: 1,
        condition: 'good',
        lastChecked: isoDay(-15),
      },
      {
        id: 'AS-5',
        name: 'Desktop computer',
        tag: 'IT-PC-01',
        category: 'Computer lab',
        location: 'Computer lab',
        quantity: 30,
        condition: 'good',
        lastChecked: isoDay(-20),
      },
      {
        id: 'AS-6',
        name: 'Glass beakers (250 ml)',
        tag: 'LAB-BKR-01',
        category: 'Science lab',
        location: 'Lab 1',
        quantity: 48,
        condition: 'damaged',
        lastChecked: isoDay(-1),
      },
      {
        id: 'AS-7',
        name: 'Library books, reference',
        tag: 'LIB-REF',
        category: 'Library',
        location: 'Library',
        quantity: 640,
        condition: 'good',
        lastChecked: isoDay(-30),
      },
      {
        id: 'AS-8',
        name: 'Fire extinguisher',
        tag: 'SAF-FE-04',
        category: 'Safety',
        location: 'Ground floor',
        quantity: 6,
        condition: 'good',
        lastChecked: isoDay(-40),
      },
    ],
    damage: [
      {
        id: 'DM-1',
        assetId: 'AS-6',
        text: '6 beakers cracked during the class 9 practical.',
        severity: 'minor',
        at: at(-1, 13, 20),
        by: 'Lab assistant',
        status: 'open',
      },
    ],
    fees: [
      {
        id: 'FS-1',
        grades: [1, 2, 3, 4],
        term: 'Term 2',
        items: [
          { name: 'Tuition', paise: 1_800_000 },
          { name: 'Computer', paise: 150_000 },
          { name: 'Activities', paise: 100_000 },
        ],
        status: 'approved',
        updatedAt: at(-30, 10),
      },
      {
        id: 'FS-2',
        grades: [5, 6, 7],
        term: 'Term 2',
        items: [
          { name: 'Tuition', paise: 2_100_000 },
          { name: 'Lab', paise: 150_000 },
          { name: 'Computer', paise: 150_000 },
        ],
        status: 'pending',
        approvalId: 'APR-0391',
        updatedAt: at(-1, 16, 30),
      },
    ],
    syllabus: [],
    lessonPlans: [],
    notifications: [],
    branding: {
      displayName: schoolName.replace(/\s*\(Demo\)\s*/, ''),
      motto: 'Knowledge, character, service',
      mono,
    },
    leaveBalance: {},
  };
  db.approvals.push(
    {
      id: 'APR-0390',
      type: 'holiday',
      title: 'Founders’ day',
      detail: 'School holiday for the whole school. Staff attend the morning function.',
      scope: `Whole school, ${fmt(isoDay(18))}`,
      requestedBy: ADMIN,
      requestedAt: at(0, 9, 5),
      status: 'pending',
      ref: { kind: 'holiday', id: 'HL-4' },
    },
    {
      id: 'APR-0391',
      type: 'fee_structure',
      title: 'Fee structure, classes 5–7, Term 2',
      detail:
        'Tuition ₹21,000, lab ₹1,500 (was ₹1,200), computer ₹1,500. Category concessions unchanged.',
      scope: 'Classes 5 to 7',
      requestedBy: ADMIN,
      requestedAt: at(-1, 16, 30),
      status: 'pending',
      ref: { kind: 'fees', id: 'FS-2' },
    },
  );
  return db;
}

export interface ApiSeedInput {
  sections: Section[];
  subjects: Subject[];
  /** In creation order (the staff directory). */
  staff: DirectoryStaff[];
  students: Student[];
  timings: Timings | null;
}

/** Ties the demo modules to the school's real records. Runs once per school. */
export function apiSeed(db: SchoolDb, input: ApiSeedInput): void {
  // Two parts, each once: school records (needs sections, subjects, staff) and student records
  // (attendance, marks), which wait until someone who can read students opens the app.
  const doApi = !db.seeded.api;
  const doStudents = !db.seeded.students && input.students.length > 0;
  if (!doApi && !doStudents) return;
  const r = rng(input.sections.map((s) => s.id).join(''));
  const teachers = input.staff.filter((s) => s.staffType === 'teaching');
  const nonTeaching = input.staff.filter((s) => s.staffType === 'non_teaching');
  const workingDays = input.timings?.workingDays ?? [1, 2, 3, 4, 5, 6];
  const periods = input.timings?.periodCount ?? 7;
  const byName = (id: string) => input.staff.find((s) => s.id === id)?.fullName ?? 'Teacher';
  const sectionLabel = (s: Section) => `${s.className.replace(/^Class\s*/i, '')}-${s.name}`;

  // Sections that have students get a timetable, a class teacher, attendance and marks.
  const busy = input.sections.filter((s) => s.studentCount > 0).slice(0, 12);
  const studentsOf = (sectionId: string) =>
    input.students.filter((st) => st.enrollment?.sectionId === sectionId);
  // Main subjects first (the API lists subjects alphabetically).
  const PRIORITY = ['MATH', 'SCI', 'ENG', 'HIN', 'SST', 'MAR', 'COMP', 'EVS'];
  const rank = (code: string) => PRIORITY.indexOf(code) + 1 || 99;
  const subjects = input.subjects
    .filter((s) => s.status === 'active')
    .sort((a, b) => rank(a.code) - rank(b.code) || a.name.localeCompare(b.name));
  const core = subjects.slice(0, Math.min(6, subjects.length));

  // Rooms and class teachers. The first teacher added is class teacher of 8-B when it exists.
  input.sections.forEach((s, i) => (db.rooms[s.id] = `R-${100 + s.grade * 10 + (i % 4) + 1}`));
  const sortedTeachers = teachers;
  const eightB = busy.find((s) => s.grade === 8 && s.name === 'B');
  const ctOrder = eightB ? [eightB, ...busy.filter((s) => s !== eightB)] : busy;
  ctOrder.forEach((s, i) => {
    const t = sortedTeachers[i % Math.max(1, sortedTeachers.length)];
    if (t) db.classTeachers[s.id] = t.id;
  });

  // Each teacher is the main teacher of one subject; a clash-free weekly grid per section.
  const subjectTeacher = new Map<string, string>();
  core.forEach((sub, i) => {
    const t = sortedTeachers[i % Math.max(1, sortedTeachers.length)];
    if (t) subjectTeacher.set(sub.id, t.id);
  });
  if (doApi && core.length && sortedTeachers.length) {
    for (const day of workingDays) {
      for (let p = 1; p <= periods; p++) {
        const taken = new Set<string>();
        busy.forEach((s, si) => {
          // About one free period a day per section (library or games), so teachers get breaks.
          if ((si + day + p) % periods === 0) return;
          let slot: Slot | null = null;
          for (let k = 0; k < core.length; k++) {
            const sub = core[(si + p + day + k) % core.length]!;
            const t = subjectTeacher.get(sub.id);
            if (t && !taken.has(t)) {
              slot = { subjectId: sub.id, teacherId: t, room: db.rooms[s.id] ?? '' };
              taken.add(t);
              break;
            }
          }
          if (!slot) {
            const free = sortedTeachers.find((t) => !taken.has(t.id));
            const sub = core[(si + p) % core.length]!;
            if (free) {
              slot = { subjectId: sub.id, teacherId: free.id, room: db.rooms[s.id] ?? '' };
              taken.add(free.id);
            }
          }
          if (slot) {
            db.timetable[s.id] ??= {};
            db.timetable[s.id]![String(day)] ??= {};
            db.timetable[s.id]![String(day)]![String(p)] = slot;
          }
        });
      }
    }
    busy.forEach((s) => (db.ttStatus[s.id] = 'published'));
    if (eightB) db.ttStatus[eightB.id] = 'pending';
  }

  // Attendance: the last 12 school days, and today for all but two sections.
  const schoolDays: string[] = [];
  for (let back = 1; schoolDays.length < 12 && back < 30; back++) {
    const d = new Date(Date.now() - back * DAY);
    if (workingDays.includes(d.getDay() === 0 ? 7 : d.getDay())) schoolDays.push(isoDay(-back));
  }
  const todayWorking = workingDays.includes(new Date().getDay() === 0 ? 7 : new Date().getDay());
  if (doStudents)
    busy.forEach((s, i) => {
      const kids = studentsOf(s.id);
      const days = [...schoolDays];
      if (todayWorking && i >= 2) days.push(isoDay(0));
      db.attendance[s.id] = {};
      for (const date of days) {
        const marks: Record<string, Mark> = {};
        kids.forEach((k) => {
          const x = r();
          marks[k.id] = x < 0.05 ? 'A' : x < 0.07 ? 'L' : 'P';
        });
        db.attendance[s.id]![date] = {
          marks,
          by: byName(db.classTeachers[s.id] ?? ''),
          at: `${date}T03:15:00.000Z`,
        };
      }
    });

  // Staff check-in history.
  if (doApi)
    for (const date of [...schoolDays, ...(todayWorking ? [isoDay(0)] : [])]) {
      db.staffDays[date] = {};
      input.staff.forEach((s) => {
        const x = r();
        const isToday = date === isoDay(0);
        db.staffDays[date]![s.id] =
          x < 0.04
            ? { status: 'leave' }
            : {
                status: 'present',
                in: `0${7 + Math.floor(r() * 2)}:${String(10 + Math.floor(r() * 45)).padStart(2, '0')}`,
                out: isToday ? undefined : `14:${String(30 + Math.floor(r() * 25))}`,
              };
      });
    }

  // Exams and marks.
  const grades = [...new Set(input.sections.map((s) => s.grade))].sort((a, b) => a - b);
  const paper = (offset: number) =>
    core.map((s, i) => ({ subjectId: s.id, date: isoDay(offset + i), maxMarks: 25 }));
  if (doApi)
    db.exams = [
      {
        id: 'EX-1',
        name: 'Unit Test 1',
        kind: 'unit_test',
        grades,
        papers: paper(-70),
        status: 'published',
      },
      {
        id: 'EX-2',
        name: 'Unit Test 2',
        kind: 'unit_test',
        grades,
        papers: paper(-30),
        status: 'results_pending',
        approvalId: 'APR-0392',
      },
      {
        id: 'EX-3',
        name: 'Unit Test 3',
        kind: 'unit_test',
        grades,
        papers: paper(5),
        status: 'marks_open',
        marksDueOn: isoDay(14),
      },
      {
        id: 'EX-4',
        name: 'Half-yearly examination',
        kind: 'term',
        grades,
        papers: core.map((s, i) => ({ subjectId: s.id, date: isoDay(40 + i * 2), maxMarks: 80 })),
        status: 'draft',
      },
    ];
  if (doStudents)
    for (const examId of ['EX-1', 'EX-2']) {
      db.marks[examId] = {};
      busy.forEach((s) => {
        db.marks[examId]![s.id] = {};
        core.forEach((sub) => {
          const values: Record<string, number | null> = {};
          studentsOf(s.id).forEach((k) => (values[k.id] = Math.round(8 + r() * 17)));
          db.marks[examId]![s.id]![sub.id] = {
            values,
            submittedBy: byName(subjectTeacher.get(sub.id) ?? ''),
            submittedAt: at(-25, 15),
          };
        });
      });
    }

  // Homework and messages for each busy section.
  const HW = [
    'Exercise 7.2, questions 1 to 10',
    'Read chapter 6 and write a summary',
    'Practice worksheet, set B',
    'Learn the definitions for the class test',
  ];
  if (doApi)
    busy.forEach((s, si) => {
      core.slice(0, 3).forEach((sub, k) => {
        const teacher = subjectTeacher.get(sub.id);
        db.homework.push({
          id: `HW-${si}-${k}`,
          sectionId: s.id,
          subjectId: sub.id,
          title: `${sub.name}: ${HW[(si + k) % HW.length]}`,
          details: 'Write neatly in your notebook. Bring it to class for checking.',
          assignedOn: isoDay(-k),
          dueOn: isoDay(2 - k),
          by: { name: byName(teacher ?? ''), role: 'Teacher', staffId: teacher },
        });
      });
      db.messages.push({
        id: `MS-${si}`,
        audience: { kind: 'section', sectionId: s.id },
        text: `${sectionLabel(s)}: bring your science practical file tomorrow. It will be checked in period 3.`,
        by: { name: byName(db.classTeachers[s.id] ?? ''), role: 'Class teacher' },
        at: at(-1, 15, 10),
      });
    });
  if (doApi)
    db.messages.push({
      id: 'MS-S1',
      audience: { kind: 'school' },
      text: 'School closes at 12 noon on Saturday for the sports meet. Buses leave at 12:15.',
      by: { name: 'Principal', role: 'Principal' },
      at: at(0, 9),
    });

  // Leave: balances, one pending request, one approved, and today's absence with cover needed.
  const allStaff = [...teachers, ...nonTeaching];
  if (doApi)
    allStaff.forEach(
      (s) =>
        (db.leaveBalance[s.id] = {
          'Casual leave': 8,
          'Sick leave': 6,
          'Earned leave': 10,
          'Half day': 4,
        } as Record<LeaveType, number>),
    );
  const [t1, t2, t3] = sortedTeachers;
  if (doApi && t1) {
    db.leaves.push({
      id: 'LV-1',
      staffId: t1.id,
      name: t1.fullName,
      role: 'Teacher',
      type: 'Casual leave',
      from: isoDay(4),
      to: isoDay(5),
      reason: 'Family function in Amravati.',
      status: 'pending',
      approvalId: 'APR-0393',
      appliedAt: at(0, 8, 15),
    });
  }
  if (doApi && t3) {
    db.leaves.push({
      id: 'LV-2',
      staffId: t3.id,
      name: t3.fullName,
      role: 'Teacher',
      type: 'Sick leave',
      from: isoDay(0),
      to: isoDay(0),
      reason: 'Fever.',
      status: 'approved',
      appliedAt: at(0, 7, 55),
    });
    // Cover needed today for t3's periods.
    const today = String(new Date().getDay() === 0 ? 7 : new Date().getDay());
    busy.forEach((s) => {
      Object.entries(db.timetable[s.id]?.[today] ?? {}).forEach(([p, slot]) => {
        if (slot.teacherId === t3.id) {
          db.substitutions.push({
            id: `SB-${s.id.slice(-4)}-${p}`,
            date: isoDay(0),
            sectionId: s.id,
            period: Number(p),
            subjectId: slot.subjectId,
            absentTeacherId: t3.id,
            reason: 'Sick leave',
            status: 'open',
          });
        }
      });
    });
  }

  // Approvals tied to real records.
  const add = (a: Approval) => db.approvals.push(a);
  if (doApi && eightB) {
    add({
      id: 'APR-0394',
      type: 'timetable_publication',
      title: `Timetable, ${sectionLabel(eightB)}`,
      detail:
        'Revised timetable for the winter session. Period 1 moves to 8:10 am; two teacher swaps for Science.',
      scope: `${sectionLabel(eightB)}, this academic year`,
      requestedBy: ADMIN,
      requestedAt: at(0, 9, 42),
      status: 'pending',
      ref: { kind: 'timetable', id: eightB.id },
    });
  }
  if (doApi)
    add({
      id: 'APR-0392',
      type: 'results_publication',
      title: 'Results, Unit Test 2',
      detail: 'Unit Test 2 marks for all sections. All marks verified by subject teachers.',
      scope: 'All classes, Unit Test 2',
      requestedBy: { name: 'Vice Principal', role: 'Vice Principal' },
      requestedAt: at(-1, 14, 20),
      status: 'pending',
      ref: { kind: 'exam', id: 'EX-2' },
    });
  if (doApi && t1) {
    add({
      id: 'APR-0393',
      type: 'staff_leave',
      title: `Casual leave, ${t1.fullName}`,
      detail: `Casual leave on ${fmt(isoDay(4))} and ${fmt(isoDay(5))} for a family function. Periods need substitutes.`,
      scope: `${t1.fullName}, 2 days`,
      requestedBy: { name: t1.fullName, role: 'Teacher' },
      requestedAt: at(0, 8, 15),
      status: 'pending',
      ref: { kind: 'leave', id: 'LV-1' },
    });
  }
  if (doApi && t2 && busy[0]) {
    add({
      id: 'APR-0395',
      type: 'room_swap',
      title: 'Room swap request',
      detail: `Swap to Lab 1 for ${sectionLabel(busy[0])} Science on Friday, period 3. Lab 1 is free then.`,
      scope: `${sectionLabel(busy[0])}, Friday period 3`,
      requestedBy: { name: t2.fullName, role: 'Teacher' },
      requestedAt: at(0, 10, 5),
      status: 'pending',
      ref: { kind: 'room_swap', id: `${busy[0].id}|5|3|Lab 1` },
    });
  }
  if (doApi)
    add({
      id: 'APR-0380',
      type: 'teacher_assignment_change',
      title: 'Teacher assignment change',
      detail: 'Move the English teacher of 7-A to 6-A mid-term.',
      scope: '7-A, English',
      requestedBy: ADMIN,
      requestedAt: at(-9, 10),
      status: 'rejected',
      decidedBy: { name: 'Vice Principal', role: 'Vice Principal' },
      decidedAt: at(-8, 12),
      comment: 'A mid-term change would disrupt 7-A. Revisit in April.',
    });

  // Non-teaching tasks for the first non-teaching staff member.
  const nt = nonTeaching[0];
  if (doApi && nt) {
    const T = (
      id: string,
      title: string,
      detail: string,
      due: number,
      priority: 'high' | 'normal' | 'low',
      status: 'open' | 'in_progress' | 'done',
    ) =>
      db.tasks.push({
        id,
        title,
        detail,
        assigneeId: nt.id,
        assigneeName: nt.fullName,
        due: isoDay(due),
        priority,
        status,
        updates: status === 'open' ? [] : [{ at: at(-1, 11), text: 'Started.', by: nt.fullName }],
        createdBy: 'School office',
      });
    T(
      'TK-1',
      'Set up Lab 1 for the class 10 practical',
      '20 microscopes, slides and stains for 10-A, period 3.',
      0,
      'high',
      'in_progress',
    );
    T(
      'TK-2',
      'Monthly equipment check, Lab 2',
      'Check balances, burners and glassware. Report anything damaged.',
      1,
      'normal',
      'open',
    );
    T(
      'TK-3',
      'Restock chemicals register',
      'Update the register after the last order arrived.',
      3,
      'low',
      'open',
    );
    T(
      'TK-4',
      'Clean and label the new beakers',
      '48 beakers, 250 ml. Label with the lab code.',
      -2,
      'normal',
      'done',
    );
    db.assets.forEach((a) => (a.category === 'Science lab' ? (a.custodianId = nt.id) : undefined));
  }

  // Syllabus for the grades in use, and lesson plans for the first teacher.
  if (doApi)
    grades.slice(-3).forEach((g) =>
      core.slice(0, 4).forEach((sub, i) =>
        db.syllabus.push({
          id: `SY-${g}-${i}`,
          grade: g,
          subjectId: sub.id,
          title: `${sub.name}, class ${g}`,
          chapters: Array.from({ length: 8 }, (_, c) => ({
            name: `Chapter ${c + 1}`,
            done: c < 5,
          })),
          updatedAt: at(-40, 10),
        }),
      ),
    );
  if (doApi && t1 && busy[0] && core[0]) {
    ['Linear equations in one variable', 'Understanding quadrilaterals', 'Data handling'].forEach(
      (ch, i) =>
        db.lessonPlans.push({
          id: `LP-${i}`,
          staffId: t1.id,
          sectionId: (eightB ?? busy[0]!).id,
          subjectId: core[0]!.id,
          chapter: ch,
          objectives:
            'Solve problems step by step; practice with worksheet; quick quiz at the end.',
          week: isoDay(-7 + i * 7),
          status: i === 0 ? 'done' : i === 1 ? 'in_progress' : 'planned',
        }),
    );
  }

  if (doApi)
    db.notifications.push(
      {
        id: 'N-1',
        roles: ['principal', 'vice_principal'],
        title: 'Sections without attendance today',
        desc: 'Two sections have not marked attendance yet.',
        at: at(0, 9, 30),
        icon: 'alert',
        readBy: [],
      },
      {
        id: 'N-2',
        roles: ['school_admin'],
        title: 'Fee structure sent for approval',
        desc: 'Classes 5 to 7, Term 2.',
        at: at(-1, 16, 31),
        icon: 'bill',
        readBy: [],
      },
      {
        id: 'N-3',
        roles: ['teacher'],
        title: 'Marks entry is open',
        desc: `Unit Test 3, until ${fmt(isoDay(14))}`,
        at: at(-1, 9),
        icon: 'pen',
        readBy: [],
      },
      {
        id: 'N-4',
        roles: ['non_teaching_staff'],
        title: 'New task: Set up Lab 1',
        desc: 'For the class 10 practical, period 3.',
        at: at(0, 8, 20),
        icon: 'list',
        readBy: [],
      },
      {
        id: 'N-5',
        roles: ['principal', 'vice_principal', 'school_admin', 'teacher', 'non_teaching_staff'],
        title: 'Winter uniform from next week',
        desc: 'Notice from the school office.',
        at: at(-5, 11),
        icon: 'mega',
        readBy: [],
      },
    );

  db.seeded.api = true;
  if (doStudents) db.seeded.students = true;
}

function fmt(isoDate: string) {
  const d = new Date(`${isoDate}T00:00:00`);
  return `${d.getDate()} ${d.toLocaleString('en-IN', { month: 'short' })}`;
}

/** The next occurrence of month/day on or after `from` (default today). */
function nextDate(month: number, day: number, from?: string): string {
  const base = from ? new Date(`${from}T00:00:00`) : new Date();
  let y = base.getFullYear();
  const candidate = (yy: number) => new Date(yy, month - 1, day);
  if (candidate(y) < new Date(base.getFullYear(), base.getMonth(), base.getDate())) y++;
  const d = candidate(y);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
