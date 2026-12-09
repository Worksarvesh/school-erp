import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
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
import { DATE_PATTERN } from '../common/dates.js';

export class CreateHomeworkDto {
  @IsUUID()
  sectionId!: string;

  @IsUUID()
  subjectId!: string;

  @IsString()
  @Length(1, 120)
  title!: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  details?: string;

  @Matches(DATE_PATTERN, { message: 'dueDate must be YYYY-MM-DD' })
  dueDate!: string;

  /** Leave out when the work carries no marks. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  maxMarks?: number;
}

export class HomeworkRecordDto {
  @IsUUID()
  studentId!: string;

  @IsBoolean()
  done!: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  marks?: number | null;
}

export class SaveRecordsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => HomeworkRecordDto)
  records!: HomeworkRecordDto[];
}
