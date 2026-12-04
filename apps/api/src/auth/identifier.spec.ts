import {
  displayUsername,
  normalizeIdentifier,
  normalizePhone,
  normalizeUsername,
} from './identifier.js';

describe('normalizePhone', () => {
  it('normalises Indian numbers and rejects emails and junk', () => {
    expect(normalizePhone(' 98765 43210 ')).toBe('+919876543210');
    expect(normalizePhone('asha@example.test')).toBeNull();
    expect(normalizePhone('12')).toBeNull();
  });
});

describe('normalizeIdentifier', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['+91 98765-43210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['+14155552671', '+14155552671'],
  ])('normalises phone %s to E.164', (input, expected) => {
    expect(normalizeIdentifier(input)).toBe(expected);
  });

  it('lower-cases and trims email', () => {
    expect(normalizeIdentifier('  Asha.Rao@Example.TEST ')).toBe('asha.rao@example.test');
  });

  it.each(['', '12', 'not-an-email@', '@x.com', 'hello', '%', '+91%'])(
    'returns null for %j',
    (input) => {
      expect(normalizeIdentifier(input)).toBeNull();
    },
  );
});

describe('normalizeUsername', () => {
  it.each([
    ['SCH0001S0001', 'sch0001s0001'],
    [' sch0001ts0042 ', 'sch0001ts0042'],
    ['Sch0002Nts0001', 'sch0002nts0001'],
    ['SCH0001VP0001', 'sch0001vp0001'],
    ['SCH0001A0001', 'sch0001a0001'],
    ['SCH10000S12345', 'sch10000s12345'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeUsername(input)).toBe(expected);
    expect(normalizeIdentifier(input)).toBe(expected);
  });

  it.each(['SCH001S0001', 'SCH0001E0001', 'SCH0001S001', 'SCH0001X0001', 'sch0001', '9876543210'])(
    'rejects %s',
    (input) => {
      expect(normalizeUsername(input)).toBeNull();
    },
  );

  it('shows usernames in capitals', () => {
    expect(displayUsername('sch0001nts0001')).toBe('SCH0001NTS0001');
  });
});
