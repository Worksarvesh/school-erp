import { MEDIUM_LANGUAGES } from '@school-erp/shared-types';

/**
 * Semi-English: these catalogue subject categories are taught from English-medium textbooks; every
 * other subject from the base language. The one place this rule lives.
 */
export const SEMI_ENGLISH_CATEGORIES: readonly string[] = ['Mathematics', 'Science'];

/** The only board and state with catalogue books in V1. */
export const SUPPORTED_BOARD = { board: 'state_board', boardState: 'Maharashtra' } as const;

export type SuggestionReason = 'board_not_supported' | 'no_books_for_medium';

/** One catalogue query: books in `medium`, limited to (or excluding) some subject categories. */
export interface CatalogueFilter {
  medium: string;
  categories?: { in: readonly string[] } | { notIn: readonly string[] };
}

export function boardSupported(school: {
  board: string | null;
  boardState: string | null;
}): boolean {
  return school.board === SUPPORTED_BOARD.board && school.boardState === SUPPORTED_BOARD.boardState;
}

/** The catalogue `medium` of a school medium for a subject category. */
export function catalogueMedium(
  medium: { languageCode: string; semiEnglish: boolean },
  subjectCategory: string,
): string {
  if (medium.semiEnglish && SEMI_ENGLISH_CATEGORIES.includes(subjectCategory)) {
    return 'English';
  }
  return MEDIUM_LANGUAGES.find((m) => m.code === medium.languageCode)?.name ?? medium.languageCode;
}

/** The catalogue queries that together give every book a school medium may use. */
export function catalogueFilters(medium: {
  languageCode: string;
  semiEnglish: boolean;
}): CatalogueFilter[] {
  const base = catalogueMedium({ ...medium, semiEnglish: false }, '');
  if (!medium.semiEnglish) {
    return [{ medium: base }];
  }
  return [
    { medium: base, categories: { notIn: SEMI_ENGLISH_CATEGORIES } },
    { medium: 'English', categories: { in: SEMI_ENGLISH_CATEGORIES } },
  ];
}

const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * 0 same name, 1 one name contains the other, 2 a word in common (or the same first 4 letters,
 * so "Maths" finds "Mathematics"), 3 no match. Case and punctuation are ignored.
 */
export function subjectMatchScore(schoolSubject: string, catalogueSubject: string): number {
  const aw = words(schoolSubject);
  const bw = words(catalogueSubject);
  const a = aw.join(' ');
  const b = bw.join(' ');
  if (a === '' || b === '') {
    return 3;
  }
  if (a === b) {
    return 0;
  }
  if (a.includes(b) || b.includes(a)) {
    return 1;
  }
  const stem = (w: string) => (w.length >= 4 ? w.slice(0, 4) : w);
  const bStems = new Set(bw.map(stem));
  return aw.some((w) => bStems.has(stem(w))) ? 2 : 3;
}

/** Best subject-name match first; ties keep their order (subject, title, bookId). */
export function rankBooks<T extends { subjectName: string }>(
  books: T[],
  schoolSubject: string,
): T[] {
  return books
    .map((book, i) => ({ book, i, score: subjectMatchScore(schoolSubject, book.subjectName) }))
    .sort((x, y) => x.score - y.score || x.i - y.i)
    .map((x) => x.book);
}
