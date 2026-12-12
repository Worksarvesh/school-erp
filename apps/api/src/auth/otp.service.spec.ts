import { NotEnabledException } from '../common/errors.js';
import { loadAppConfig } from '../config/app-config.js';
import type { PrismaService } from '../database/prisma.service.js';
import { FixedOtpProvider } from './otp.js';
import { OtpService } from './otp.service.js';

const BASE = {
  OTP_PROVIDER: 'fixed',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
  OTP_HASH_SECRET: 'o'.repeat(32),
};
const DEMO = '+919146324098';
const OTHER = '+919000000001';

function service(env: Record<string, string>) {
  const config = loadAppConfig({ ...BASE, ...env });
  const prisma = {
    $executeRaw: vi.fn(async () => 1),
    $queryRaw: vi.fn(async () => [{ result: 'ok' }]),
  };
  const otp = new OtpService(
    prisma as unknown as PrismaService,
    new FixedOtpProvider(config),
    config,
  );
  return { otp, prisma };
}

describe('OtpService with OTP_FIXED_PHONES (store review demo number only)', () => {
  for (const APP_ENV of ['staging', 'production']) {
    it(`${APP_ENV}: issues and checks the fixed code for a listed number only`, async () => {
      const { otp, prisma } = service({
        APP_ENV,
        NODE_ENV: 'production',
        OTP_FIXED_PHONES: DEMO,
        OTP_FIXED_CODE: '123456',
      });
      await otp.issue(DEMO, 'principal_login', null);
      await expect(otp.verify(DEMO, ['principal_login'], '123456')).resolves.toBe('ok');

      await expect(otp.issue(OTHER, 'principal_login', null)).rejects.toBeInstanceOf(
        NotEnabledException,
      );
      await expect(otp.issue(OTHER, 'principal_registration', null)).rejects.toBeInstanceOf(
        NotEnabledException,
      );
      await expect(otp.verify(OTHER, ['principal_login'], '123456')).rejects.toBeInstanceOf(
        NotEnabledException,
      );
      // Only the demo number ever reached the database.
      expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
      expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    });
  }

  it('development without a list: every number gets the fixed code (unchanged)', async () => {
    const { otp, prisma } = service({ APP_ENV: 'development' });
    await otp.issue(OTHER, 'principal_login', null);
    await otp.issue(DEMO, 'principal_login', null);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(2);
  });

  it('development with a list: scoped the same way', async () => {
    const { otp } = service({ APP_ENV: 'development', OTP_FIXED_PHONES: DEMO });
    await expect(otp.issue(OTHER, 'principal_login', null)).rejects.toBeInstanceOf(
      NotEnabledException,
    );
  });
});
