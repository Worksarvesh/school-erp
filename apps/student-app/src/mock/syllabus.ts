/**
 * Sample syllabi for tests and sample-data mode (the Syllabus screens read GET /my-syllabi), shaped like `GET /v1/schools/:schoolId/my-syllabi`
 * (docs/api/school-syllabus.md): the published syllabi of the student's class and section medium,
 * one per subject, chapters in the school's order. No teaching progress in V1.
 */

import type { MySyllabi, MySyllabus, MySyllabusChapter } from '@/api/types';

export type { MySyllabi, MySyllabus, MySyllabusChapter };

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
