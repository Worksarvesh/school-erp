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
import { Type } from 'class-transformer';
import { DATE_PATTERN } from '../common/dates.js';

export const LEAVE_TYPES = ['casual', 'sick', 'earned', 'other'] as const;
export const LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const;

const date = { message: 'must be YYYY-MM-DD' };

export class ApplyLeaveDto {
  @IsIn(LEAVE_TYPES)
  leaveType!: (typeof LEAVE_TYPES)[number];

  @Matches(DATE_PATTERN, date)
  from!: string;

  @Matches(DATE_PATTERN, date)
  to!: string;

  @IsString()
  @Length(1, 500)
  reason!: string;
}

export class ListLeaveQuery {
  @IsOptional()
  @IsIn(LEAVE_STATUSES)
  status?: (typeof LEAVE_STATUSES)[number];
}

export class RejectLeaveDto {
  @IsString()
  @Length(1, 500)
  reason!: string;
}

export class DateQuery {
  /** Default: today in India. */
  @IsOptional()
  @Matches(DATE_PATTERN, date)
  date?: string;
}

export class FreeTeachersQuery {
  @Matches(DATE_PATTERN, date)
  date!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(15)
  periodNo!: number;

  /** The period's subject, to tag teachers who teach it. */
  @IsOptional()
  @IsUUID()
  subjectId?: string;
}

export class AssignSubstituteDto {
  @Matches(DATE_PATTERN, date)
  date!: string;

  @IsUUID()
  sectionId!: string;

  @IsInt()
  @Min(1)
  @Max(15)
  periodNo!: number;

  @IsUUID()
  substituteStaffId!: string;
}

export class ChangeSubstituteDto {
  @IsUUID()
  substituteStaffId!: string;
}
