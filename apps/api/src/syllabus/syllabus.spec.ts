import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { normalizeProfile, SaveSchoolProfileDto } from '../tenancy/school-profile.dto.js';
import { ReorderChaptersDto } from './syllabus.dto.js';
import {
  boardSupported,
  catalogueMedium,
  cleanTopics,
  isSemiEnglishSubject,
  rankBooks,
  SEMI_ENGLISH_SUBJECTS,
  splitTopics,
  subjectMatches,
} from './syllabus.rules.js';

const marathi = { languageCode: 'marathi', semiEnglish: false };
const semiMarathi = { languageCode: 'marathi', semiEnglish: true };

describe('semi-English medium choice (by school subject)', () => {
  it('keeps one subject list: Mathematics and Science', () => {
    expect(SEMI_ENGLISH_SUBJECTS).toEqual(['Mathematics', 'Science']);
  });

  it('uses the base language for every subject of a plain medium', () => {
    expect(catalogueMedium(marathi, 'Mathematics')).toBe('Marathi');
    expect(catalogueMedium(marathi, 'History')).toBe('Marathi');
  });

  it('uses English only for subjects that map to Mathematics or Science', () => {
    for (const s of [
      'Mathematics',
      'Maths',
      'math',
      'Science',
      'General Science',
      'Science & Technology',
    ]) {
      expect([s, catalogueMedium(semiMarathi, s)]).toEqual([s, 'English']);
    }
    for (const s of [
      'Social Science',
      'History',
      'Geography',
      'EVS',
      'Marathi',
      'English',
      'Computer Science',
    ]) {
      expect([s, catalogueMedium(semiMarathi, s)]).toEqual([s, 'Marathi']);
    }
    expect(isSemiEnglishSubject('Social Science')).toBe(false);
  });

  it('maps every medium to its catalogue name', () => {
    expect(catalogueMedium({ languageCode: 'english', semiEnglish: false }, 'Science')).toBe(
      'English',
    );
    expect(catalogueMedium({ languageCode: 'punjabi', semiEnglish: true }, 'History')).toBe(
      'Punjabi',
    );
  });
});

describe('board support', () => {
  it('suggests books only for the Maharashtra state board', () => {
    expect(boardSupported({ board: 'state_board', boardState: 'Maharashtra' })).toBe(true);
    expect(boardSupported({ board: 'cbse', boardState: null })).toBe(false);
    expect(boardSupported({ board: 'icse', boardState: null })).toBe(false);
    expect(boardSupported({ board: 'other', boardState: null })).toBe(false);
    expect(boardSupported({ board: null, boardState: null })).toBe(false);
  });
});

describe('ranking by subject name and aliases', () => {
  it('matches the same name or an alias only', () => {
    expect(subjectMatches('Mathematics', 'mathematics')).toBe(true);
    expect(subjectMatches('Maths', 'Mathematics')).toBe(true);
    expect(subjectMatches('Science', 'General Science')).toBe(true);
    expect(subjectMatches('Science', 'Science and Technology')).toBe(true);
    expect(subjectMatches('Social Science', 'History and Civics')).toBe(true);
    expect(subjectMatches('Social Science', 'Geography')).toBe(true);
    expect(subjectMatches('EVS', 'The World Around Us')).toBe(true);
    expect(subjectMatches('Social Science', 'General Science')).toBe(false);
    expect(subjectMatches('Computer Science', 'Science')).toBe(false);
    expect(subjectMatches('', 'Mathematics')).toBe(false);
  });

  it('puts matches first, marks only them, and keeps catalogue order otherwise', () => {
    const books = [
      { bookId: 'A', subjectName: 'English' },
      { bookId: 'B', subjectName: 'General Science' },
      { bookId: 'C', subjectName: 'Geography' },
      { bookId: 'D', subjectName: 'History' },
      { bookId: 'E', subjectName: 'Marathi' },
    ];
    const ranked = rankBooks(books, 'Social Science');
    expect(ranked.map((b) => [b.bookId, b.match])).toEqual([
      ['C', true],
      ['D', true],
      ['A', false],
      ['B', false],
      ['E', false],
    ]);
  });
});

describe('chapter topics', () => {
  it('splits catalogue subtopics into a list', () => {
    expect(splitTopics('वेग, त्वरण')).toEqual(['वेग', 'त्वरण']);
    expect(splitTopics(' a ;b\n, ')).toEqual(['a', 'b']);
    expect(splitTopics(null)).toEqual([]);
  });

  it('cleans request topics and keeps "no change" apart from "none"', () => {
    expect(cleanTopics(['  Speed ', '', '  ', 'Velocity'])).toEqual(['Speed', 'Velocity']);
    expect(cleanTopics([])).toEqual([]);
    expect(cleanTopics(undefined)).toBeUndefined();
  });
});

describe('school profile rules', () => {
  const dto = (v: object) => plainToInstance(SaveSchoolProfileDto, v);
  const errors = (v: object) => validateSync(dto(v)).map((e) => e.property);

  it('accepts each valid board', () => {
    expect(
      normalizeProfile(
        dto({ board: 'state_board', boardState: 'Maharashtra', minorityStatus: 'none' }),
      ),
    ).toEqual({
      board: 'state_board',
      boardState: 'Maharashtra',
      boardOther: null,
      minorityStatus: 'none',
      minorityDetail: null,
    });
    expect(normalizeProfile(dto({ board: 'cbse', minorityStatus: 'none' })).board).toBe('cbse');
    expect(
      normalizeProfile(dto({ board: 'other', boardOther: ' IB ', minorityStatus: 'none' }))
        .boardOther,
    ).toBe('IB');
    expect(
      normalizeProfile(
        dto({ board: 'icse', minorityStatus: 'linguistic', minorityDetail: 'Gujarati' }),
      ).minorityDetail,
    ).toBe('Gujarati');
  });

  it('refuses a state board without a state, or a state on another board', () => {
    expect(() => normalizeProfile(dto({ board: 'state_board', minorityStatus: 'none' }))).toThrow(
      /boardState/,
    );
    expect(() =>
      normalizeProfile(dto({ board: 'cbse', boardState: 'Maharashtra', minorityStatus: 'none' })),
    ).toThrow(/boardState/);
  });

  it('refuses "other" without its name, or a name on another board', () => {
    expect(() =>
      normalizeProfile(dto({ board: 'other', boardOther: '  ', minorityStatus: 'none' })),
    ).toThrow(/boardOther/);
    expect(() =>
      normalizeProfile(dto({ board: 'icse', boardOther: 'IB', minorityStatus: 'none' })),
    ).toThrow(/boardOther/);
  });

  it('refuses a minority detail without a minority status', () => {
    expect(() =>
      normalizeProfile(dto({ board: 'cbse', minorityStatus: 'none', minorityDetail: 'Urdu' })),
    ).toThrow(/minorityDetail/);
  });

  it('validates the DTO: board, state list and minority status', () => {
    expect(errors({ board: 'ib', minorityStatus: 'none' })).toEqual(['board']);
    expect(errors({ board: 'state_board', boardState: 'Gujarat', minorityStatus: 'none' })).toEqual(
      ['boardState'],
    );
    expect(errors({ board: 'cbse', minorityStatus: 'yes' })).toEqual(['minorityStatus']);
  });
});

describe('reorder body', () => {
  it('needs unique chapter UUIDs', () => {
    const a = '0192f0aa-0000-7000-8000-000000000001';
    const check = (chapterIds: unknown) =>
      validateSync(plainToInstance(ReorderChaptersDto, { chapterIds })).length;
    expect(check([a])).toBe(0);
    expect(check([a, a])).toBe(1);
    expect(check(['x'])).toBe(1);
    expect(check('x')).toBe(1);
  });
});
