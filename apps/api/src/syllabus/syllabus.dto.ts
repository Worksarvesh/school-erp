import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateIf,
} from 'class-validator';

export class SuggestionsQuery {
  @IsUUID()
  classId!: string;

  @IsUUID()
  subjectId!: string;

  @IsUUID()
  schoolMediumId!: string;
}

export class ListSyllabiQuery {
  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  classId?: string;

  @IsOptional()
  @IsUUID()
  schoolMediumId?: string;
}

export class CreateSyllabusDto {
  @IsUUID()
  academicYearId!: string;

  @IsUUID()
  classId!: string;

  @IsUUID()
  subjectId!: string;

  @IsUUID()
  schoolMediumId!: string;
}

export class ImportSyllabusDto {
  /** A catalogue textbook id, e.g. "TC1001". */
  @IsString()
  @Length(1, 40)
  bookId!: string;

  /** Replace the chapters the syllabus already has (else 409 syllabus_has_chapters). */
  @IsOptional()
  @IsBoolean()
  replace?: boolean;
}

export class CreateChapterDto {
  @IsString()
  @Length(1, 300)
  title!: string;

  /** Part or section heading, e.g. "भाग - 1". */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 200)
  section?: string | null;

  /** As printed: "1", "2.4". */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 20)
  chapterNo?: string | null;

  /** One entry per topic, in order; blank entries are dropped. Replaces the list on update. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @Length(0, 300, { each: true })
  topics?: string[];
}

export class UpdateChapterDto {
  @IsOptional()
  @IsString()
  @Length(1, 300)
  title?: string;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 200)
  section?: string | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(0, 20)
  chapterNo?: string | null;

  /** One entry per topic, in order; blank entries are dropped. Replaces the list on update. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  @Length(0, 300, { each: true })
  topics?: string[];
}

export class ReorderChaptersDto {
  /** Every chapter id of the syllabus, in the new order. */
  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  chapterIds!: string[];
}
