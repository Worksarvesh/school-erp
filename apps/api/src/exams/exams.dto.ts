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
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateExamDto {
  @IsString()
  @Length(1, 60)
  name!: string;

  @IsInt()
  @Min(1)
  @Max(1000)
  maxMarks!: number;

  @IsInt()
  @Min(0)
  @Max(1000)
  passMarks!: number;
}

export class SheetQuery {
  @IsUUID()
  examId!: string;

  @IsUUID()
  sectionId!: string;

  @IsUUID()
  subjectId!: string;
}

export class ExamQuery {
  @IsUUID()
  examId!: string;
}

export class EntryDto {
  @IsUUID()
  studentId!: string;

  /** Absent from the request or null: not entered, or the student was absent. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  marks?: number | null;

  @IsBoolean()
  absent!: boolean;
}

export class SaveSheetDto extends SheetQuery {
  /** Draft sheets may be partial. Submitting is final and needs every student. */
  @IsBoolean()
  submit!: boolean;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => EntryDto)
  entries!: EntryDto[];
}
