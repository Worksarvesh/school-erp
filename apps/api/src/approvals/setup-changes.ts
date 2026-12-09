import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  AddMediumDto,
  BulkSetupClassesDto,
  CreateAcademicYearDto,
  CreateSectionDto,
  CreateSubjectDto,
  SaveTimingsDto,
  UpdateClassDto,
  UpdateSectionDto,
  UpdateSubjectDto,
} from '../academics/academics.dto.js';
import { SaveSchoolProfileDto } from '../tenancy/school-profile.dto.js';

// A mixin base must take `...args: any[]` (TS2545).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ctor = new (...args: any[]) => object;

/**
 * One setup change in a `setup_change` request: the academics DTO of the matching direct route,
 * plus `change` (which one) and the two display fields the staff app shows (`cls`, `docs`).
 */
function change<T extends Ctor>(name: string, Base: T) {
  class Change extends Base {
    @IsIn([name])
    change!: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    cls?: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    docs?: string;
  }
  return Change;
}

class ClassUpdate extends UpdateClassDto {
  @IsUUID()
  classId!: string;

  /** The class's full section list for the year: missing names are added, others closed. */
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(26)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 20, { each: true })
  sectionNames?: string[];

  @ValidateIf((o: ClassUpdate) => o.sectionNames !== undefined)
  @IsUUID()
  academicYearId?: string;
}

class ClassRef {
  @IsUUID()
  classId!: string;
}

class SectionUpdate extends UpdateSectionDto {
  @IsUUID()
  sectionId!: string;
}

class SectionRef {
  @IsUUID()
  sectionId!: string;
}

class SubjectUpdate extends UpdateSubjectDto {
  @IsUUID()
  subjectId!: string;
}

/** By name, as the setup screens pick them; a name the school does not have yet is created. */
class ClassSubjects {
  @IsUUID()
  classId!: string;

  @IsArray()
  @ArrayMaxSize(40)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 80, { each: true })
  subjectNames!: string[];
}

class Timings extends SaveTimingsDto {
  @IsUUID()
  academicYearId!: string;
}

class MediumRef {
  @IsUUID()
  mediumId!: string;
}

class SyllabusRef {
  @IsUUID()
  syllabusId!: string;
}

export const SETUP_CHANGES = {
  'classes.bulk': change('classes.bulk', BulkSetupClassesDto),
  'class.update': change('class.update', ClassUpdate),
  'class.delete': change('class.delete', ClassRef),
  'section.create': change('section.create', CreateSectionDto),
  'section.update': change('section.update', SectionUpdate),
  'section.delete': change('section.delete', SectionRef),
  'subject.create': change('subject.create', CreateSubjectDto),
  'subject.update': change('subject.update', SubjectUpdate),
  'class.subjects': change('class.subjects', ClassSubjects),
  timings: change('timings', Timings),
  'medium.add': change('medium.add', AddMediumDto),
  'medium.remove': change('medium.remove', MediumRef),
  profile: change('profile', SaveSchoolProfileDto),
  'syllabus.publish': change('syllabus.publish', SyllabusRef),
  'syllabus.unpublish': change('syllabus.unpublish', SyllabusRef),
} as const;

export type SetupChangeName = keyof typeof SETUP_CHANGES;
export const SETUP_CHANGE_NAMES = Object.keys(SETUP_CHANGES) as SetupChangeName[];

/** A validated setup change (fields of its DTO, typed loosely: `apply` reads them by name). */
export type SetupChange = { change: SetupChangeName; cls?: string; docs?: string } & Record<
  string,
  unknown
>;

/** `academic_year` request: a new year, or (with yearId) new name and dates for an existing one. */
export class AcademicYearChange extends CreateAcademicYearDto {
  @IsOptional()
  @IsUUID()
  yearId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  cls?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  docs?: string;
}
