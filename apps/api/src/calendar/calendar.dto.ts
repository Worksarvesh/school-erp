import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DATE_PATTERN } from '../common/dates.js';

export const CALENDAR_AUDIENCES = ['whole_school', 'students', 'staff'] as const;
export type CalendarAudienceKey = (typeof CALENDAR_AUDIENCES)[number];
export const HOLIDAY_KINDS = [
  'public_holiday',
  'school_holiday',
  'vacation',
  'exam_break',
] as const;
export type HolidayKind = (typeof HOLIDAY_KINDS)[number];

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListCalendarQuery {
  @Matches(DATE_PATTERN, { message: 'from must be YYYY-MM-DD' })
  from!: string;

  @Matches(DATE_PATTERN, { message: 'to must be YYYY-MM-DD' })
  to!: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeCancelled?: boolean;
}

/** A school event (not a holiday: holidays come from approved holiday requests). */
export class CreateEventDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @Matches(DATE_PATTERN, { message: 'startsOn must be YYYY-MM-DD' })
  startsOn!: string;

  /** Default: the start date. */
  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'endsOn must be YYYY-MM-DD' })
  endsOn?: string;

  @IsOptional()
  @IsIn(CALENDAR_AUDIENCES)
  audience?: CalendarAudienceKey;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  description?: string;
}

/**
 * Payload of a holiday approval request (the staff app's holiday form). Labels are the app's own
 * (kind "Public holiday", audience "Whole school"); with eventId the request changes that holiday.
 */
export interface HolidayPayload {
  name: string;
  from: string;
  to?: string;
  kind?: string;
  audience?: string;
  note?: string;
  eventId?: string;
}
