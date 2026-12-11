import { MEDIUM_LANGUAGE_CODES, type MediumLanguageCode } from '../common/mediums.js';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { DATE_PATTERN, TIME_PATTERN } from '../common/dates.js';

const YEAR_STATUSES = ['planned', 'active', 'closed'] as const;
const RECORD_STATUSES = ['active', 'inactive'] as const;

export class CreateAcademicYearDto {
  /** e.g. "2026–27" */
  @IsString()
  @Length(1, 40)
  name!: string;

  @Matches(DATE_PATTERN, { message: 'startsOn must be YYYY-MM-DD' })
  startsOn!: string;

  @Matches(DATE_PATTERN, { message: 'endsOn must be YYYY-MM-DD' })
  endsOn!: string;

  @IsOptional()
  @IsIn(YEAR_STATUSES)
  status?: (typeof YEAR_STATUSES)[number];
}

export class UpdateAcademicYearDto {
  @IsOptional()
  @IsString()
  @Length(1, 40)
  name?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'startsOn must be YYYY-MM-DD' })
  startsOn?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'endsOn must be YYYY-MM-DD' })
  endsOn?: string;

  /** Making a year active closes the year that was active. */
  @IsOptional()
  @IsIn(YEAR_STATUSES)
  status?: (typeof YEAR_STATUSES)[number];
}

export class SaveTimingsDto {
  /** 1 = Monday ... 7 = Sunday */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  workingDays!: number[];

  @Matches(TIME_PATTERN, { message: 'dayStart must be HH:MM' })
  dayStart!: string;

  @Matches(TIME_PATTERN, { message: 'dayEnd must be HH:MM' })
  dayEnd!: string;

  @IsInt()
  @Min(10)
  @Max(120)
  periodMinutes!: number;

  @IsInt()
  @Min(1)
  @Max(15)
  periodCount!: number;
}

export class CreateClassDto {
  /** e.g. "Class 8" */
  @IsString()
  @Length(1, 40)
  name!: string;

  @IsInt()
  @Min(-2) // Nursery -2, LKG -1, UKG 0
  @Max(12)
  grade!: number;

  @IsOptional()
  @IsInt()
  @Min(-2)
  @Max(100)
  displayOrder?: number;
}

export class UpdateClassDto {
  @IsOptional()
  @IsString()
  @Length(1, 40)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(-2)
  @Max(100)
  displayOrder?: number;

  @IsOptional()
  @IsIn(RECORD_STATUSES)
  status?: (typeof RECORD_STATUSES)[number];
}

export class BulkClassItemDto {
  @IsString()
  @Length(1, 40)
  name!: string;

  @IsInt()
  @Min(-2) // Nursery -2, LKG -1, UKG 0
  @Max(12)
  grade!: number;
}

/** Setup wizard: several classes at once, each with the same sections for one year. */
export class BulkSetupClassesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => BulkClassItemDto)
  classes!: BulkClassItemDto[];

  @IsUUID()
  academicYearId!: string;

  /** e.g. ["A", "B", "C"]; may be empty. */
  @IsArray()
  @ArrayMaxSize(26)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 20, { each: true })
  sectionNames!: string[];
}

export class CreateSectionDto {
  @IsUUID()
  academicYearId!: string;

  @IsUUID()
  classId!: string;

  /** e.g. "A" */
  @IsString()
  @Length(1, 20)
  name!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  capacity?: number;

  /** One of the school's mediums. Left out: the school's only medium, if it has exactly one. */
  @IsOptional()
  @IsUUID()
  schoolMediumId?: string;
}

export class UpdateSectionDto {
  @IsOptional()
  @IsString()
  @Length(1, 20)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  capacity?: number;

  @IsOptional()
  @IsIn(RECORD_STATUSES)
  status?: (typeof RECORD_STATUSES)[number];

  /** The section's medium: one of the school's mediums. */
  @IsOptional()
  @IsUUID()
  schoolMediumId?: string;
}

export class ListSectionsQuery {
  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  classId?: string;
}

export class CreateSubjectDto {
  @IsString()
  @Length(1, 80)
  name!: string;

  /** Upper case letters, digits and dashes, e.g. "MATH". */
  @Matches(/^[A-Z0-9-]{1,12}$/, { message: 'code must be 1-12 capital letters, digits or dashes' })
  code!: string;
}

export class UpdateSubjectDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;

  @IsOptional()
  @IsIn(RECORD_STATUSES)
  status?: (typeof RECORD_STATUSES)[number];
}

export class SetClassSubjectsDto {
  @IsArray()
  @ArrayMaxSize(40)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  subjectIds!: string[];
}

export class AddMediumDto {
  @IsIn(MEDIUM_LANGUAGE_CODES)
  languageCode!: MediumLanguageCode;

  /** Mathematics and Science from English-medium books. Not allowed for English. */
  @IsOptional()
  @IsBoolean()
  semiEnglish?: boolean;
}
