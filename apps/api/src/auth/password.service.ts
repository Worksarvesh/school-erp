import { randomBytes, randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
export const TEMPORARY_PASSWORD_LENGTH = 6;
export const TEMPORARY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

// OWASP minimum for argon2id: 19 MiB memory, 2 iterations, 1 lane.
const OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordService {
  private dummyHash?: Promise<string>;

  /** Password rules: length only (10-128), no composition rules. */
  isAcceptable(password: string): boolean {
    return password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
  }

  hash(password: string): Promise<string> {
    if (!this.isAcceptable(password)) {
      throw new Error(`Password must be ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} characters`);
    }
    return argon2.hash(password, OPTIONS);
  }

  /**
   * A temporary password for a school-issued account: 6 random characters from 56 that cannot be
   * mistaken for each other when copied by hand (no 0/O, 1/l/I). 56^6 is about 3,000 crore.
   * Shown once; the account must set its own password at first sign-in.
   */
  generateTemporary(): string {
    let password = '';
    for (let i = 0; i < TEMPORARY_PASSWORD_LENGTH; i++) {
      password += TEMPORARY_ALPHABET[randomInt(TEMPORARY_ALPHABET.length)];
    }
    return password;
  }

  /** Hash for a generated temporary password (exempt from the length rule for chosen ones). */
  hashTemporary(password: string): Promise<string> {
    if (password.length !== TEMPORARY_PASSWORD_LENGTH) {
      throw new Error('Not a temporary password');
    }
    return argon2.hash(password, OPTIONS);
  }

  /**
   * Hash for a temporary password the issuer typed or generated in the app (6-20 characters,
   * letters and digits, checked by the DTO). Still temporary: must be changed at first sign-in.
   */
  hashIssued(password: string): Promise<string> {
    if (password.length < TEMPORARY_PASSWORD_LENGTH || password.length > 20) {
      throw new Error('Not an issued password');
    }
    return argon2.hash(password, OPTIONS);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  /**
   * Same work as a real verify, always false. Used for unknown or disabled accounts so the
   * response time does not reveal whether an account exists.
   */
  async verifyDummy(password: string): Promise<false> {
    this.dummyHash ??= argon2.hash(randomBytes(32).toString('hex'), OPTIONS);
    await this.verify(await this.dummyHash, password);
    return false;
  }
}
