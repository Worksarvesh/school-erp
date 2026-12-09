import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsInt,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DATE_PATTERN } from '../common/dates.js';

export const ATTENDANCE_STATUSES = ['present', 'absent'] as const;
export type AttendanceStatusKey = (typeof ATTENDANCE_STATUSES)[number];

export class RegistersQuery {
  @IsUUID()
  sectionId!: string;

  @Matches(DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export class MonthQuery {
  @IsUUID()
  sectionId!: string;

  @Matches(MONTH_PATTERN, { message: 'month must be YYYY-MM' })
  month!: string;
}

export class SectionQuery {
  @IsUUID()
  sectionId!: string;
}

export class StudentHistoryQuery {
  @IsUUID()
  sectionId!: string;

  /** With a month, the response also lists that month's days for the student. */
  @IsOptional()
  @Matches(MONTH_PATTERN, { message: 'month must be YYYY-MM' })
  month?: string;
}

export class DailyStatusQuery {
  @Matches(DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date!: string;
}

export class MarkDto {
  @IsUUID()
  studentId!: string;

  @IsIn(ATTENDANCE_STATUSES)
  status!: AttendanceStatusKey;
}

/** The whole sheet: every student on the section's roster, once. Saving again replaces it. */
export class SaveDailyDto {
  @IsUUID()
  sectionId!: string;

  @Matches(DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  /** Required for a correction (attendance.manage, e.g. the Admin on a past day): why it changes. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => MarkDto)
  marks!: MarkDto[];
}

export class PeriodRefDto {
  @IsUUID()
  sectionId!: string;

  @Matches(DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsInt()
  @Min(1)
  @Max(15)
  periodNo!: number;

  @IsUUID()
  subjectId!: string;

  /** Required for a correction (attendance.manage, e.g. the Admin on a past day): why it changes. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class SavePeriodDto extends PeriodRefDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => MarkDto)
  marks!: MarkDto[];
}

/**
 * Clears one student's mark on a daily sheet, or on a period sheet when periodNo and subjectId are
 * given (back to unmarked). Same rules as saving; a correction needs a reason.
 */
export class ResetMarkDto {
  @IsUUID()
  sectionId!: string;

  @Matches(DATE_PATTERN, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @IsUUID()
  studentId!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(15)
  periodNo?: number;

  @IsOptional()
  @IsUUID()
  subjectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
