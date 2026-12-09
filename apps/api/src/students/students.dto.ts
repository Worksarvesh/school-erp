import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { DATE_PATTERN } from '../common/dates.js';

/** The guardian's relation to the student: a contact field on the student record. */
export const GUARDIAN_RELATIONS = ['father', 'mother', 'guardian'] as const;

const GENDERS = ['male', 'female', 'other'] as const;
const STATUSES = ['admitted', 'active', 'inactive', 'transferred'] as const;

export class CreateStudentDto {
  @IsString()
  @Length(1, 120)
  fullName!: string;

  /** Required and unique in the school (parent link codes use it). */
  @IsString()
  @Length(1, 30)
  admissionNumber!: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'dateOfBirth must be YYYY-MM-DD' })
  dateOfBirth?: string;

  @IsOptional()
  @IsIn(GENDERS)
  gender?: (typeof GENDERS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 120)
  guardianName?: string;

  /** Indian numbers may omit +91. */
  @IsOptional()
  @IsString()
  @Length(6, 20)
  guardianPhone?: string;

  @IsOptional()
  @IsIn(GUARDIAN_RELATIONS)
  guardianRelation?: (typeof GUARDIAN_RELATIONS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 300)
  address?: string;

  /** Enrol straight into this section (its academic year). */
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  rollNumber?: number;
}

export class UpdateStudentDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  fullName?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'dateOfBirth must be YYYY-MM-DD' })
  dateOfBirth?: string;

  @IsOptional()
  @IsIn(GENDERS)
  gender?: (typeof GENDERS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 120)
  guardianName?: string;

  @IsOptional()
  @IsString()
  @Length(6, 20)
  guardianPhone?: string;

  @IsOptional()
  @IsIn(GUARDIAN_RELATIONS)
  guardianRelation?: (typeof GUARDIAN_RELATIONS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 300)
  address?: string;

  /** inactive / transferred suspend the student's access; admitted / active restore it. */
  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];
}

export class EnrollStudentDto {
  @IsUUID()
  sectionId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999)
  rollNumber?: number;
}

export class ListStudentsQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 100;

  /** `nextCursor` from the previous page. */
  @IsOptional()
  @IsUUID()
  cursor?: string;

  /** Students actively enrolled in this section. */
  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];

  /** Name or admission number contains (case-insensitive). */
  @IsOptional()
  @IsString()
  @Length(1, 60)
  q?: string;
}
