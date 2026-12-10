// The API's own copy of packages/shared-types/src/mediums.ts. The API never loads a workspace
// package at runtime (Node runs its compiled JS, and @school-erp/shared-types ships TypeScript), so
// the values are repeated here; mediums.spec.ts fails if the two lists differ.
/**
 * Mediums of instruction a school can offer (the UDISE medium list). `code` is stable and stored in
 * `school_mediums.language_code`; `name` is the English name, which is also the catalogue's
 * `medium` value for the languages the curriculum catalogue has books in.
 */
export const MEDIUM_LANGUAGES = [
  // The 10 Maharashtra mediums first, then the rest A-Z, then Other (the order pickers show).
  { code: 'marathi', name: 'Marathi' },
  { code: 'english', name: 'English' },
  { code: 'hindi', name: 'Hindi' },
  { code: 'urdu', name: 'Urdu' },
  { code: 'gujarati', name: 'Gujarati' },
  { code: 'sindhi', name: 'Sindhi' },
  { code: 'kannada', name: 'Kannada' },
  { code: 'telugu', name: 'Telugu' },
  { code: 'tamil', name: 'Tamil' },
  { code: 'bengali', name: 'Bengali' },
  { code: 'assamese', name: 'Assamese' },
  { code: 'kashmiri', name: 'Kashmiri' },
  { code: 'konkani', name: 'Konkani' },
  { code: 'malayalam', name: 'Malayalam' },
  { code: 'manipuri', name: 'Manipuri' },
  { code: 'nepali', name: 'Nepali' },
  { code: 'odia', name: 'Odia' },
  { code: 'punjabi', name: 'Punjabi' },
  { code: 'sanskrit', name: 'Sanskrit' },
  { code: 'other', name: 'Other' },
] as const;

export type MediumLanguageCode = (typeof MEDIUM_LANGUAGES)[number]['code'];

export const MEDIUM_LANGUAGE_CODES: readonly MediumLanguageCode[] = MEDIUM_LANGUAGES.map(
  (m) => m.code,
);

/** Semi-English is allowed for every language except English itself. */
export const canBeSemiEnglish = (code: MediumLanguageCode): boolean => code !== 'english';

export const SCHOOL_BOARDS = ['state_board', 'cbse', 'icse', 'other'] as const;
export type SchoolBoard = (typeof SCHOOL_BOARDS)[number];

/** States whose board a school can pick in V1. */
export const BOARD_STATES = ['Maharashtra'] as const;
export type BoardState = (typeof BOARD_STATES)[number];

export const MINORITY_STATUSES = ['none', 'linguistic', 'religious'] as const;
export type MinorityStatus = (typeof MINORITY_STATUSES)[number];
