/**
 * Mediums of instruction a school can offer (the UDISE medium list). `code` is stable and stored in
 * `school_mediums.language_code`; `name` is the English name, which is also the catalogue's
 * `medium` value for the languages the curriculum catalogue has books in.
 */
export const MEDIUM_LANGUAGES = [
  { code: 'assamese', name: 'Assamese' },
  { code: 'bengali', name: 'Bengali' },
  { code: 'gujarati', name: 'Gujarati' },
  { code: 'hindi', name: 'Hindi' },
  { code: 'kannada', name: 'Kannada' },
  { code: 'kashmiri', name: 'Kashmiri' },
  { code: 'konkani', name: 'Konkani' },
  { code: 'malayalam', name: 'Malayalam' },
  { code: 'manipuri', name: 'Manipuri' },
  { code: 'marathi', name: 'Marathi' },
  { code: 'nepali', name: 'Nepali' },
  { code: 'odia', name: 'Odia' },
  { code: 'punjabi', name: 'Punjabi' },
  { code: 'sanskrit', name: 'Sanskrit' },
  { code: 'sindhi', name: 'Sindhi' },
  { code: 'tamil', name: 'Tamil' },
  { code: 'telugu', name: 'Telugu' },
  { code: 'urdu', name: 'Urdu' },
  { code: 'english', name: 'English' },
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
