import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { DATE_PATTERN } from '../common/dates.js';

export const STAFF_TYPES = ['admin', 'vice_principal', 'teaching', 'non_teaching'] as const;
export type StaffTypeKey = (typeof STAFF_TYPES)[number];
const STATUSES = ['active', 'inactive'] as const;
const GENDERS = ['male', 'female', 'other'] as const;

/** School-issued temporary password chosen by the issuer: 6-20 characters, letters and digits. */
export const ISSUED_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d)[!-~]{6,20}$/;

/** Optional fields shared by create and update. */
class StaffProfileFields {
  @IsOptional()
  @IsIn(GENDERS)
  gender?: (typeof GENDERS)[number];

  /** Teaching staff only: the subjects they teach (replaces the list on update). */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsUUID('all', { each: true })
  subjectIds?: string[];

  /** Teaching staff only: the section they are class teacher of. null on update clears it. */
  @IsOptional()
  @IsUUID()
  classTeacherOfSectionId?: string | null;
}

export class CreateDesignationDto {
  /** e.g. "Lab assistant" */
  @IsString()
  @Length(1, 60)
  name!: string;
}

export class UpdateDesignationDto {
  @IsOptional()
  @IsString()
  @Length(1, 60)
  name?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];
}

export class CreateStaffDto extends StaffProfileFields {
  @IsString()
  @Length(1, 120)
  fullName!: string;

  @IsIn(STAFF_TYPES)
  staffType!: StaffTypeKey;

  /** Required for non-teaching staff, not allowed for other types. */
  @IsOptional()
  @IsUUID()
  designationId?: string;

  /** Indian numbers may omit +91. */
  @IsOptional()
  @IsString()
  @Length(6, 20)
  mobile?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'joiningDate must be YYYY-MM-DD' })
  joiningDate?: string;
}

export class UpdateStaffDto extends StaffProfileFields {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  fullName?: string;

  @IsOptional()
  @IsUUID()
  designationId?: string;

  @IsOptional()
  @IsString()
  @Length(6, 20)
  mobile?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'joiningDate must be YYYY-MM-DD' })
  joiningDate?: string;

  /** inactive suspends the member's access to the school; active restores it. */
  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];
}

export class ListStaffQuery {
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

  @IsOptional()
  @IsIn(STAFF_TYPES)
  staffType?: StaffTypeKey;

  @IsOptional()
  @IsIn(STATUSES)
  status?: (typeof STATUSES)[number];

  /** Name contains (case-insensitive). */
  @IsOptional()
  @IsString()
  @Length(1, 60)
  q?: string;
}

export class ResetPasswordDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  reason?: string;

  /** Optional password chosen by the issuer (else one is generated). Still temporary: the person sets their own at first sign-in. */
  @IsOptional()
  @Matches(ISSUED_PASSWORD, {
    message: 'password must be 6-20 characters with letters and numbers',
  })
  password?: string;
}
