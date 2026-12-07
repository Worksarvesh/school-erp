import { MEDIUM_LANGUAGES } from '@school-erp/shared-types';

/**
 * School subject name → catalogue subject names it also matches (besides its own name). Keys and
 * values are compared case-, punctuation- and "&"/"and"-insensitively. The one place this list
 * lives; add a line when a school names a subject differently from the textbook.
 */
export const SUBJECT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  'Social Science': ['History', 'History and Civics', 'History and Political Science', 'Geography'],
  'Social Studies': ['History', 'History and Civics', 'History and Political Science', 'Geography'],
  Science: ['General Science', 'Science and Technology'],
  'General Science': ['Science', 'Science and Technology'],
  'Science and Technology': ['Science', 'General Science'],
  EVS: ['Environmental Studies', 'The World Around Us'],
  'Environmental Studies': ['The World Around Us'],
  Maths: ['Mathematics'],
  Math: ['Mathematics'],
};

/**
 * Semi-English: a school subject that matches one of these catalogue subjects is taught from
 * English-medium textbooks; every other subject only from the base language.
 */
export const SEMI_ENGLISH_SUBJECTS: readonly string[] = ['Mathematics', 'Science'];

/** The only board and state with catalogue books in V1. */
export const SUPPORTED_BOARD = { board: 'state_board', boardState: 'Maharashtra' } as const;

export type SuggestionReason = 'board_not_supported' | 'no_books_for_medium';

export function boardSupported(school: {
  board: string | null;
  boardState: string | null;
}): boolean {
  return school.board === SUPPORTED_BOARD.board && school.boardState === SUPPORTED_BOARD.boardState;
}

export const normName = (s: string): string =>
  (
    s
      .toLowerCase()
      .replace(/&/g, ' and ')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).join(' ');

const ALIASES = new Map(
  Object.entries(SUBJECT_ALIASES).map(([k, v]) => [normName(k), new Set(v.map(normName))]),
);

/** The catalogue subject names a school subject matches: its own name and its aliases. */
export function catalogueNames(schoolSubject: string): Set<string> {
  const own = normName(schoolSubject);
  return new Set([own, ...(ALIASES.get(own) ?? [])].filter(Boolean));
}

/** Exact or alias match between a school subject and a catalogue subject. */
export function subjectMatches(schoolSubject: string, catalogueSubject: string): boolean {
  return catalogueNames(schoolSubject).has(normName(catalogueSubject));
}

/** Whether a semi-English medium takes this subject from English-medium books. */
export function isSemiEnglishSubject(schoolSubject: string): boolean {
  const names = catalogueNames(schoolSubject);
  return SEMI_ENGLISH_SUBJECTS.some((s) => names.has(normName(s)));
}

/** The catalogue `medium` of the books offered for one school subject in one school medium. */
export function catalogueMedium(
  medium: { languageCode: string; semiEnglish: boolean },
  schoolSubject: string,
): string {
  if (medium.semiEnglish && isSemiEnglishSubject(schoolSubject)) {
    return 'English';
  }
  return MEDIUM_LANGUAGES.find((m) => m.code === medium.languageCode)?.name ?? medium.languageCode;
}

/**
 * Exact or alias matches first (`match: true`), then the rest of the grade's books in that
 * medium; ties keep catalogue order (subject, title, bookId).
 */
export function rankBooks<T extends { subjectName: string }>(
  books: T[],
  schoolSubject: string,
): (T & { match: boolean })[] {
  const marked = books.map((book) => ({
    ...book,
    match: subjectMatches(schoolSubject, book.subjectName),
  }));
  return [...marked.filter((b) => b.match), ...marked.filter((b) => !b.match)];
}

/** Catalogue `subtopics` text ("वेग, त्वरण") → one topic per entry, trimmed, blanks dropped. */
export function splitTopics(subtopics: string | null): string[] {
  return (subtopics ?? '')
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Topics from a request: trimmed, blanks dropped; undefined stays undefined (no change). */
export function cleanTopics(topics: string[] | undefined): string[] | undefined {
  return topics?.map((t) => t.trim()).filter(Boolean);
}
