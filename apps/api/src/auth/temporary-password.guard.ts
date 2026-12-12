import {
  type CanActivate,
  type ExecutionContext,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ApiException } from '../common/errors.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import { CredentialsService } from './credentials.service.js';
import { IdentityResolver } from './identity.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOW_TEMPORARY_PASSWORD = 'allowTemporaryPassword';

/** A route an account on a temporary password may still call: read itself, set a password, sign out. */
export const AllowTemporaryPassword = () => SetMetadata(ALLOW_TEMPORARY_PASSWORD, true);

/**
 * Global guard: an account still on its temporary password (first sign-in, or after a reset) gets
 * 403 `password_change_required` on every signed-in route except the @AllowTemporaryPassword()
 * ones, until it sets its own password. Calls without a valid token pass on to the route's own
 * guard (401 or public). Principals (OTP, no credentials row) are never on a temporary password.
 *
 * Exception (user decisions 2026-12-12, "Set your password" is optional for staff and students):
 * active staff (Admin, Vice Principal, teaching, non-teaching) and students may go on while the
 * temporary password has not expired: school routes of a school where they are active staff or
 * student, and the other signed-in routes. Once it expires the old refusal applies again.
 */
@Injectable()
export class TemporaryPasswordGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly identity: IdentityResolver,
    private readonly credentials: CredentialsService,
    private readonly tenancy: TenancyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>(ALLOW_TEMPORARY_PASSWORD, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const identity = await this.identity.resolve(request);
    if (identity?.mustChangePassword && !(await this.mayGoOn(request, identity.userId))) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'password_change_required',
        'Set a new password to continue',
      );
    }
    return true;
  }

  /** Staff or a student on an unexpired temporary password (see the class comment). */
  private async mayGoOn(request: Request, userId: string): Promise<boolean> {
    const schoolId = (request.params as Record<string, string | undefined>).schoolId;
    if (schoolId !== undefined && !UUID.test(schoolId)) {
      return false;
    }
    const expiresAt = await this.credentials.temporaryPasswordExpiresAt(userId);
    if (expiresAt === null || expiresAt.getTime() <= Date.now()) {
      return false;
    }
    return this.tenancy.mayKeepTemporaryPassword(userId, schoolId);
  }
}
