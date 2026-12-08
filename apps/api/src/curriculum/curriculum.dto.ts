import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';

export const MEDIUMS = [
  'English',
  'Marathi',
  'Hindi',
  'Urdu',
  'Gujarati',
  'Kannada',
  'Sindhi',
  'Telugu',
  'Tamil',
  'Bengali',
] as const;
export const STREAMS = ['General', 'Common', 'Science', 'Commerce', 'Arts'] as const;
export const DEFAULT_BOARD_CODE = 'MSBSHSE';
export const DEFAULT_ACADEMIC_YEAR = '2026-27';

/** Filters shared by /textbooks and /subjects. */
export class CurriculumSubjectsQuery {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  grade!: number;

  @IsOptional()
  @IsIn(MEDIUMS)
  medium?: (typeof MEDIUMS)[number];

  /** Matches textbooks for this stream and those for every stream ('Common'). */
  @IsOptional()
  @IsIn(STREAMS)
  stream?: (typeof STREAMS)[number];

  @IsOptional()
  @IsString()
  @Length(1, 20)
  boardCode: string = DEFAULT_BOARD_CODE;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/)
  academicYear: string = DEFAULT_ACADEMIC_YEAR;
}

export class CurriculumTextbooksQuery extends CurriculumSubjectsQuery {
  /** Exact standard English subject name, as returned by /subjects. */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  subjectName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;

  /** `nextCursor` from the previous page (a bookId). */
  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{1,40}$/)
  cursor?: string;
}
