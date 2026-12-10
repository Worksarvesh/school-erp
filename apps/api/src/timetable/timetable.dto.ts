import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TIME_PATTERN } from '../common/dates.js';

export class TimetableConfigDto {
  @IsInt()
  @Min(1)
  @Max(15)
  periods!: number;

  @IsInt()
  @Min(10)
  @Max(120)
  periodMinutes!: number;

  /** School start, 'HH:MM'. */
  @Matches(TIME_PATTERN, { message: 'startsAt must be HH:MM' })
  startsAt!: string;

  /** Break after this period; 0 = no break. */
  @IsInt()
  @Min(0)
  @Max(14)
  breakAfter!: number;

  @IsInt()
  @Min(0)
  @Max(120)
  breakMinutes!: number;
}

export class TimetableSlotDto {
  @IsUUID()
  sectionId!: string;

  /** 0 = Monday ... 5 = Saturday. */
  @IsInt()
  @Min(0)
  @Max(5)
  day!: number;

  @IsInt()
  @Min(1)
  @Max(15)
  periodNo!: number;

  @IsUUID()
  staffId!: string;

  @IsOptional()
  @IsUUID()
  subjectId?: string;
}

/** The whole school timetable: saving replaces every slot. */
export class SaveTimetableDto {
  @ValidateNested()
  @Type(() => TimetableConfigDto)
  config!: TimetableConfigDto;

  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => TimetableSlotDto)
  slots!: TimetableSlotDto[];
}
