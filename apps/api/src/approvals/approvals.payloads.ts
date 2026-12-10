import { BadRequestException } from '@nestjs/common';
import { isUuid } from '../common/uuid.js';
import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';
import type { ApprovalType } from '../generated/prisma/enums.js';
import { TeacherAssignmentChangeDto } from '../staff/assignments.dto.js';
import { CreateStaffDto } from '../staff/staff.dto.js';
import { CreateStudentDto } from '../students/students.dto.js';
import {
  AcademicYearChange,
  SETUP_CHANGE_NAMES,
  SETUP_CHANGES,
  type SetupChange,
  type SetupChangeName,
} from './setup-changes.js';
import type { HolidayPayload } from '../calendar/calendar.dto.js';

/** Largest payload accepted, as JSON text. */
const MAX_PAYLOAD_BYTES = 16 * 1024;

/** The six class and section changes of the prototype (CHG_OP): requests sent with only these
 * names (no `change`) predate applying setup changes and still only record the decision. */
export const SETUP_OPS = ['addClass', 'addSec', 'editClass', 'delClass', 'editSec', 'delSec'];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
type Check = (v: unknown) => boolean;
const text: Check = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 300;
const date: Check = (v) => typeof v === 'string' && DATE.test(v);
const oneOf =
  (values: string[]): Check =>
  (v) =>
    typeof v === 'string' && values.includes(v);

/**
 * Required fields of the types that only record a decision today (their modules are later slices).
 * Other fields are kept as sent, so the app can apply the change after approval.
 */
const REQUIRED: Partial<Record<ApprovalType, Record<string, Check>>> = {
  setup_change: { op: oneOf(SETUP_OPS) },
  academic_year: { name: text },
  holiday: { name: text, from: date },
  fee_structure: { classes: text },
  timetable: { section: text },
  staff_leave: { from: date, to: date },
  room_swap: { from: text, to: text },
};

export type ValidPayload =
  | { kind: 'staff'; dto: CreateStaffDto }
  | { kind: 'student'; dto: CreateStudentDto }
  | { kind: 'assignment'; dto: TeacherAssignmentChangeDto }
  | { kind: 'setup'; dto: SetupChange }
  | { kind: 'year'; dto: AcademicYearChange }
  | { kind: 'holiday'; data: HolidayPayload }
  | { kind: 'results'; examId: string }
  | { kind: 'record'; data: Record<string, unknown> };

/** Checks a request's payload for its type; throws 400 with the problems found. */
export function validatePayload(
  type: ApprovalType,
  payload: Record<string, unknown>,
): ValidPayload {
  if (JSON.stringify(payload).length > MAX_PAYLOAD_BYTES) {
    throw invalid(['payload is too large']);
  }
  if (type === 'teacher_addition' || type === 'non_teaching_staff_addition') {
    const dto = check(CreateStaffDto, payload);
    const want = type === 'teacher_addition' ? 'teaching' : 'non_teaching';
    if (dto.staffType !== want) {
      throw invalid([`payload.staffType must be ${want}`]);
    }
    return { kind: 'staff', dto };
  }
  if (type === 'student_admission') {
    return { kind: 'student', dto: check(CreateStudentDto, payload) };
  }
  // With a staffId the change is applied on approval; without one (older app requests) it only
  // records the decision, like the types of later slices.
  if (type === 'teacher_assignment_change' && 'staffId' in payload) {
    const dto = check(TeacherAssignmentChangeDto, payload);
    if ((dto.role === 'subject_teacher') !== Boolean(dto.subjectId)) {
      throw invalid([
        dto.role === 'subject_teacher'
          ? 'payload.subjectId is required for a subject teacher'
          : 'payload.subjectId is only for a subject teacher',
      ]);
    }
    return { kind: 'assignment', dto };
  }
  // Setup changes and academic years with their data are applied on approval; older requests
  // without it only record the decision.
  if (type === 'setup_change' && 'change' in payload) {
    const name = payload.change as SetupChangeName;
    if (!SETUP_CHANGE_NAMES.includes(name)) {
      throw invalid([`payload.change must be one of: ${SETUP_CHANGE_NAMES.join(', ')}`]);
    }
    const cls = SETUP_CHANGES[name] as new () => object;
    return { kind: 'setup', dto: check(cls, payload) as unknown as SetupChange };
  }
  if (type === 'academic_year' && 'startsOn' in payload) {
    return { kind: 'year', dto: check(AcademicYearChange, payload) };
  }
  // With an examId the exam's results are published on approval; older requests only record it.
  if (type === 'results_publication' && 'examId' in payload) {
    if (typeof payload.examId !== 'string' || !isUuid(payload.examId)) {
      throw invalid(['payload.examId must be a UUID']);
    }
    return { kind: 'results', examId: payload.examId };
  }
  if (type === 'holiday') {
    const problems = holidayProblems(payload);
    if (problems.length) {
      throw invalid(problems);
    }
    return { kind: 'holiday', data: payload as unknown as HolidayPayload };
  }
  const problems = Object.entries(REQUIRED[type] ?? {})
    .filter(([key, ok]) => !ok(payload[key]))
    .map(([key]) => `payload.${key} is missing or not valid`);
  if (problems.length) {
    throw invalid(problems);
  }
  return { kind: 'record', data: payload };
}

function check<T extends object>(cls: new () => T, payload: Record<string, unknown>): T {
  const dto = plainToInstance(cls, payload);
  const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length) {
    throw invalid(errors.flatMap(messages));
  }
  return dto;
}

function messages(e: ValidationError): string[] {
  return [
    ...Object.values(e.constraints ?? {}).map((m) => `payload.${m}`),
    ...(e.children ?? []).flatMap(messages),
  ];
}

/** Same shape as the ValidationPipe's errors: 400 validation_failed with the field messages. */
function invalid(details: string[]): BadRequestException {
  return new BadRequestException({ message: details });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A holiday request is applied to the calendar on approval, so its dates must be real dates. */
function holidayProblems(p: Record<string, unknown>): string[] {
  const out: string[] = [];
  if (!text(p.name)) out.push('payload.name is missing or not valid');
  if (!date(p.from) || Number.isNaN(Date.parse(String(p.from)))) {
    out.push('payload.from is missing or not valid');
  }
  if (p.to !== undefined && p.to !== '' && (!date(p.to) || String(p.to) < String(p.from))) {
    out.push('payload.to must be a date on or after payload.from');
  }
  for (const k of ['kind', 'audience'] as const) {
    if (p[k] !== undefined && p[k] !== '' && !text(p[k])) out.push(`payload.${k} is not valid`);
  }
  if (p.note !== undefined && (typeof p.note !== 'string' || p.note.length > 1000)) {
    out.push('payload.note is not valid');
  }
  if (p.eventId !== undefined && !(typeof p.eventId === 'string' && UUID.test(p.eventId))) {
    out.push('payload.eventId is not valid');
  }
  return out;
}
