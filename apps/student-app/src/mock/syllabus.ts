/**
 * MOCK DATA ONLY for the Syllabus screens, shaped like `GET /v1/schools/:schoolId/my-syllabi`
 * (docs/api/school-syllabus.md): the published syllabi of the student's class and section medium,
 * one per subject, chapters in the school's order. No teaching progress in V1.
 */

export interface MySyllabusChapter {
  id: string;
  sortOrder: number;
  section: string | null;
  chapterNo: string | null;
  title: string;
  /** One entry per topic, in order; empty when the school listed none. */
  topics: string[];
}

export interface MySyllabus {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string | null;
  publishedAt: string;
  chapters: MySyllabusChapter[];
}

/** Why `items` is empty; null when there are syllabi. */
export type MySyllabiReason =
  'not_a_student' | 'not_enrolled' | 'section_medium_not_set' | 'none_published' | null;

export interface MySyllabi {
  reason: MySyllabiReason;
  items: MySyllabus[];
}

const chapters = (
  syllabusId: string,
  list: readonly [title: string, subtopics: string | null, section?: string][],
): MySyllabusChapter[] =>
  list.map(([title, subtopics, section], i) => ({
    id: `${syllabusId}-ch${i + 1}`,
    sortOrder: i + 1,
    section: section ?? null,
    chapterNo: String(i + 1),
    title,
    topics: subtopics ? subtopics.split(', ') : [],
  }));

const syllabus = (
  id: string,
  subjectName: string,
  list: readonly [title: string, subtopics: string | null, section?: string][],
): MySyllabus => ({
  id,
  subjectId: `subject-${id}`,
  subjectName,
  subjectCode: null,
  publishedAt: '2026-06-10T09:00:00.000Z',
  chapters: chapters(id, list),
});

/**
 * What GET /my-syllabi gives this role. Parents get no syllabi until the guardian link exists
 * (slice 4): the API answers 200 with `not_a_student`, and the app shows its empty state.
 */
export function mySyllabiFor(role: 'student' | 'parent' | null): MySyllabi {
  return role === 'parent' ? { reason: 'not_a_student', items: [] } : mockMySyllabi;
}

export const mockMySyllabi: MySyllabi = {
  reason: null,
  items: [
    syllabus('english', 'English', [
      ['A Wonderful World', null, 'Unit One'],
      ['The Wind on Haunted Hill', 'Poem, Rhyme scheme', 'Unit One'],
      ['Who was Rosalind Franklin?', null, 'Unit Two'],
      ['A Letter to God', 'Reading, Writing a letter', 'Unit Two'],
      ['Grammar: Tenses', 'Simple, Continuous, Perfect'],
    ]),
    syllabus('mathematics', 'Mathematics', [
      ['Rational and Irrational Numbers', 'Rational numbers, Irrational numbers, Number line'],
      ['Parallel Lines and Transversals', 'Angles, Properties of parallel lines'],
      ['Indices and Cube Root', 'Laws of indices, Cube, Cube root'],
      ['Altitudes and Medians of a Triangle', null],
      ['Expansion Formulae', '(a+b)³, (a−b)³, Factors'],
      ['Variation', 'Direct variation, Inverse variation'],
      ['Quadrilateral: Constructions and Types', null],
      ['Discount and Commission', 'Percentage, Discount, Commission'],
    ]),
    syllabus('science', 'Science', [
      ['Living World and Classification of Microbes', 'Classification, Microbes'],
      ['Health and Diseases', 'Communicable diseases, Prevention'],
      ['Force and Pressure', 'Force, Pressure, Buoyancy'],
      ['Current Electricity and Magnetism', 'Electric current, Magnets'],
      ['Inside the Atom', 'Atom, Electrons, Protons, Neutrons'],
      ['Composition of Matter', null],
    ]),
  ],
};

/** The chapter with this id and the syllabus it belongs to. */
export function findChapter(
  data: MySyllabi,
  chapterId: string,
): { syllabus: MySyllabus; chapter: MySyllabusChapter } | undefined {
  for (const s of data.items) {
    const chapter = s.chapters.find((c) => c.id === chapterId);
    if (chapter) return { syllabus: s, chapter };
  }
  return undefined;
}
