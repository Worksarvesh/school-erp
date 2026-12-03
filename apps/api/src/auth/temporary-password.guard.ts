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
import { CredentialsService } from './credentials.service.js';
import { IdentityResolver } from './identity.js';

const ALLOW_TEMPORARY_PASSWORD = 'allowTemporaryPassword';

/** A route an account on a temporary password may still call: read itself, set a password, sign out. */
export const AllowTemporaryPassword = () => SetMetadata(ALLOW_TEMPORARY_PASSWORD, true);

/**
 * Global guard: an account still on its temporary password (first sign-in, or after a reset) gets
 * 403 `password_change_required` on every signed-in route except the @AllowTemporaryPassword()
 * ones, until it sets its own password. Calls without a valid token pass on to the route's own
 * guard (401 or public). Principals (OTP, no credentials row) are never on a temporary password.
 */
@Injectable()
export class TemporaryPasswordGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly identity: IdentityResolver,
    private readonly credentials: CredentialsService,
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
    const identity = await this.identity.resolve(context.switchToHttp().getRequest<Request>());
    if (identity && (await this.credentials.mustChangePassword(identity.userId))) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'password_change_required',
        'Set a new password to continue',
      );
    }
    return true;
  }
}
