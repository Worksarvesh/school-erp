import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsUUID,
  Matches,
  Max,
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
}

export class SavePeriodDto extends PeriodRefDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => MarkDto)
  marks!: MarkDto[];
}
