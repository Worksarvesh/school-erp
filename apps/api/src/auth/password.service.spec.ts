import { PasswordService, TEMPORARY_ALPHABET, TEMPORARY_PASSWORD } from './password.service.js';

describe('PasswordService temporary passwords', () => {
  const passwords = new PasswordService();

  it('generates 6 characters that cannot be mistaken for each other', () => {
    expect(TEMPORARY_ALPHABET).toHaveLength(56);
    expect(TEMPORARY_ALPHABET).not.toMatch(/[0O1lI]/);
    for (let i = 0; i < 2000; i++) {
      const p = passwords.generateTemporary();
      expect(p).toMatch(new RegExp(`^[${TEMPORARY_ALPHABET}]{6}$`));
      // A capital, a small letter and a digit; no character twice (no 111111, aaaaaa).
      expect(p).toMatch(TEMPORARY_PASSWORD);
      expect(new Set(p).size).toBe(6);
    }
  });

  it('rarely repeats (random, not sequential)', () => {
    const seen = new Set(Array.from({ length: 500 }, () => passwords.generateTemporary()));
    expect(seen.size).toBeGreaterThan(495);
  });

  it('hashes a temporary password with argon2id and verifies it', async () => {
    const password = passwords.generateTemporary();
    const hash = await passwords.hashIssued(password);
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await passwords.verify(hash, password)).toBe(true);
    expect(await passwords.verify(hash, `${password}x`)).toBe(false);
  });

  it('keeps temporary passwords to 6 characters with Aa1, and the 10-character rule for own ones', () => {
    for (const bad of ['Ab12c', 'Abc1234', 'abc123', 'ABC123', 'Abcdef', 'Ab12_c']) {
      expect(() => passwords.hashIssued(bad)).toThrow('Not an issued password');
    }
    expect(() => passwords.hash('abc123')).toThrow(/10-128/);
  });
});
