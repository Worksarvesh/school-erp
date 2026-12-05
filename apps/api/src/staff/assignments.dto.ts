import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

export const ASSIGNMENT_TYPES = ['class_teacher', 'subject_teacher'] as const;
export type AssignmentTypeKey = (typeof ASSIGNMENT_TYPES)[number];

/**
 * Payload of a teacher_assignment_change request that the API applies on approval: make a teacher
 * class teacher or subject teacher of a section, or end that assignment. The academic year is the
 * section's. Class teacher: no subject. Subject teacher: subjectId required.
 */
export class TeacherAssignmentChangeDto {
  @IsIn(['assign', 'end'])
  action!: 'assign' | 'end';

  @IsIn(ASSIGNMENT_TYPES)
  role!: AssignmentTypeKey;

  @IsUUID()
  staffId!: string;

  @IsUUID()
  sectionId!: string;

  @IsOptional()
  @IsUUID()
  subjectId?: string;

  /** Prototype display fields the staff app sends with every request; kept, never used. */
  @IsOptional()
  cls?: unknown;

  @IsOptional()
  docs?: unknown;
}

export class ListAssignmentsQuery {
  @IsOptional()
  @IsUUID()
  staffId?: string;

  @IsOptional()
  @IsUUID()
  sectionId?: string;

  /** true: current and ended assignments (history). Default: current only. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  includeEnded?: boolean;
}
