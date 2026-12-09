import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DATE_PATTERN } from '../common/dates.js';

export const NOTICE_AUDIENCES = [
  'all',
  'students',
  'staff',
  'teaching_staff',
  'non_teaching_staff',
  'admins',
  'sections',
] as const;
export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];
export const NOTICE_STATES = ['current', 'scheduled', 'expired', 'withdrawn'] as const;
export type NoticeState = (typeof NOTICE_STATES)[number];

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateNoticeDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  body?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  category?: string;

  @IsIn(NOTICE_AUDIENCES)
  audience!: NoticeAudience;

  /** Required for audience "sections", refused otherwise. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  sectionIds?: string[];

  @IsOptional()
  @IsBoolean()
  important?: boolean;

  /** Default today (India). */
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'publishOn must be YYYY-MM-DD' })
  publishOn?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'expiresOn must be YYYY-MM-DD' })
  expiresOn?: string;
}

/**
 * Edit a published notice. Fields left out stay as they are. The class sections of a notice are
 * fixed: a notice for selected classes keeps that audience, and no other notice can switch to it.
 */
export class UpdateNoticeDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  body?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  category?: string;

  @IsOptional()
  @IsIn(NOTICE_AUDIENCES)
  audience?: NoticeAudience;

  @IsOptional()
  @IsBoolean()
  important?: boolean;

  /** Today or later, or the notice's own publish date unchanged. */
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'publishOn must be YYYY-MM-DD' })
  publishOn?: string;

  /** null clears the expiry date. */
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'expiresOn must be YYYY-MM-DD' })
  expiresOn?: string | null;
}

export class ListNoticesQuery {
  /** Default current. Only members with notices.publish see scheduled and withdrawn notices. */
  @IsOptional()
  @IsIn(NOTICE_STATES)
  state?: NoticeState;
}
