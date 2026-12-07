import { randomUUID } from 'node:crypto';
import type { LoggerService, Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { AccessTokenService } from '../../src/auth/access-token.service.js';
import { SessionsService } from '../../src/auth/sessions.service.js';
import { configureApp } from '../../src/configure-app.js';
import { PrismaService } from '../../src/database/prisma.service.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';

/** The real AppModule (real JWT auth), wired to the test database, configured like main.ts. */
export async function createTestApp(
  prisma: PrismaClient,
  { controllers = [], logger }: { controllers?: Type[]; logger?: LoggerService } = {},
): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();
  const app = configureApp(
    moduleRef.createNestApplication<NestExpressApplication>({ logger: logger ?? false }),
  );
  await app.init();
  return app;
}

/**
 * `Authorization` header value with a real access token for `userId`, on a real session (every
 * request checks that its session is live). The user must exist.
 */
export async function bearer(app: NestExpressApplication, userId: string): Promise<string> {
  return `Bearer ${(await session(app, userId)).token}`;
}

/** A new live session for `userId` and an access token on it (to revoke it in a test). */
export async function session(
  app: NestExpressApplication,
  userId: string,
): Promise<{ sessionId: string; token: string }> {
  const { sessionId } = await app.get(SessionsService).create(userId, 'test');
  return { sessionId, token: await app.get(AccessTokenService).sign({ userId, sessionId }) };
}

/** An access token on a session that does not exist (signed correctly, so only the lookup fails). */
export async function bearerWithoutSession(
  app: NestExpressApplication,
  userId: string,
): Promise<string> {
  return `Bearer ${await app.get(AccessTokenService).sign({ userId, sessionId: randomUUID() })}`;
}
