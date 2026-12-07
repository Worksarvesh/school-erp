import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { normalizeProfile, SaveSchoolProfileDto } from '../tenancy/school-profile.dto.js';
import { ReorderChaptersDto } from './syllabus.dto.js';
import {
  boardSupported,
  catalogueFilters,
  catalogueMedium,
  rankBooks,
  SEMI_ENGLISH_CATEGORIES,
  subjectMatchScore,
} from './syllabus.rules.js';

const marathi = { languageCode: 'marathi', semiEnglish: false };
const semiMarathi = { languageCode: 'marathi', semiEnglish: true };

describe('semi-English medium choice', () => {
  it('keeps one category list: Mathematics and Science', () => {
    expect(SEMI_ENGLISH_CATEGORIES).toEqual(['Mathematics', 'Science']);
  });

  it('uses the base language for every subject of a plain medium', () => {
    expect(catalogueMedium(marathi, 'Mathematics')).toBe('Marathi');
    expect(catalogueMedium(marathi, 'History')).toBe('Marathi');
  });

  it('uses English for Mathematics and Science of a semi-English medium only', () => {
    expect(catalogueMedium(semiMarathi, 'Mathematics')).toBe('English');
    expect(catalogueMedium(semiMarathi, 'Science')).toBe('English');
    expect(catalogueMedium(semiMarathi, 'Languages')).toBe('Marathi');
    expect(catalogueMedium(semiMarathi, 'Geography')).toBe('Marathi');
  });

  it('maps every medium to its catalogue name', () => {
    expect(catalogueMedium({ languageCode: 'english', semiEnglish: false }, 'Science')).toBe(
      'English',
    );
    expect(catalogueMedium({ languageCode: 'punjabi', semiEnglish: true }, 'History')).toBe(
      'Punjabi',
    );
  });

  it('builds one catalogue query for a plain medium, two for semi-English', () => {
    expect(catalogueFilters(marathi)).toEqual([{ medium: 'Marathi' }]);
    expect(catalogueFilters(semiMarathi)).toEqual([
      { medium: 'Marathi', categories: { notIn: SEMI_ENGLISH_CATEGORIES } },
      { medium: 'English', categories: { in: SEMI_ENGLISH_CATEGORIES } },
    ]);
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

describe('ranking by subject name', () => {
  it('scores same name, containment, shared word, nothing', () => {
    expect(subjectMatchScore('Mathematics', 'mathematics')).toBe(0);
    expect(subjectMatchScore('Science', 'General Science')).toBe(1);
    expect(subjectMatchScore('Maths', 'Mathematics')).toBe(2);
    expect(subjectMatchScore('Social Studies', 'Social Science')).toBe(2);
    expect(subjectMatchScore('History', 'Mathematics')).toBe(3);
    expect(subjectMatchScore('', 'Mathematics')).toBe(3);
  });

  it('puts the best match first and keeps catalogue order otherwise', () => {
    const books = [
      { bookId: 'A', subjectName: 'English' },
      { bookId: 'B', subjectName: 'General Science' },
      { bookId: 'C', subjectName: 'History' },
      { bookId: 'D', subjectName: 'Science' },
      { bookId: 'E', subjectName: 'Marathi' },
    ];
    expect(rankBooks(books, 'Science').map((b) => b.bookId)).toEqual(['D', 'B', 'A', 'C', 'E']);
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
