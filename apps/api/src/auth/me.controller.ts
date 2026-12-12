import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuditService } from '../audit/audit.service.js';
import { ApiException } from '../common/errors.js';
import { TenancyService } from '../tenancy/tenancy.service.js';
import { UsersService } from '../users/users.service.js';
import { metaOf } from './auth.controller.js';
import { ChangePasswordDto, UpdatePreferencesDto } from './auth.dto.js';
import { AuthProvider } from './auth-provider.js';
import { AuthenticatedGuard, CurrentIdentity } from './authenticated.guard.js';
import { CredentialsService } from './credentials.service.js';
import { displayUsername } from './identifier.js';
import type { Identity, SignedInIdentity } from './identity.js';
import { SessionsService } from './sessions.service.js';
import { AllowTemporaryPassword } from './temporary-password.guard.js';
import { StepUpProvider } from './otp.js';

/** /v1/me: the signed-in user's profile, schools and devices. */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
@UseGuards(AuthenticatedGuard)
export class MeController {
  constructor(
    private readonly users: UsersService,
    private readonly tenancy: TenancyService,
    private readonly sessions: SessionsService,
    private readonly auth: AuthProvider,
    private readonly stepUp: StepUpProvider,
    private readonly credentials: CredentialsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @AllowTemporaryPassword()
  async me(@CurrentIdentity() identity: SignedInIdentity) {
    // Independent reads: two pooled connections in parallel instead of one after the other.
    const [profile, schools, pendingSchools, temporaryPasswordExpiresAt] = await Promise.all([
      this.users.getOwnProfile(identity.userId),
      this.tenancy.listMySchools(identity.userId),
      this.tenancy.listMyPendingSchools(identity.userId),
      identity.mustChangePassword
        ? this.credentials.temporaryPasswordExpiresAt(identity.userId)
        : Promise.resolve(null),
    ]);
    if (!profile) {
      throw new NotFoundException();
    }
    const { username, ...rest } = profile;
    return {
      ...rest,
      username: username ? displayUsername(username) : null,
      mustChangePassword: identity.mustChangePassword,
      // When the temporary password stops working (staff may skip changing it until then).
      temporaryPasswordExpiresAt,
      schools,
      pendingSchools,
    };
  }

  /** The caller's own app preferences (UI language). Allowed with a temporary password too. */
  @Patch('preferences')
  @AllowTemporaryPassword()
  async updatePreferences(
    @CurrentIdentity() identity: Identity,
    @Body() body: UpdatePreferencesDto,
  ): Promise<UpdatePreferencesDto> {
    await this.users.setOwnPreferredLanguage(identity.userId, body.preferredLanguage);
    return { preferredLanguage: body.preferredLanguage };
  }

  @Get('sessions')
  async listSessions(@CurrentIdentity() identity: Identity) {
    const sessions = await this.sessions.listActive(identity.userId);
    return { items: sessions.map((s) => ({ ...s, current: s.id === identity.sessionId })) };
  }

  /** Signs one device out. 404 if the session is not the caller's (or already ended). */
  @Delete('sessions/:sessionId')
  @HttpCode(204)
  async revokeSession(
    @CurrentIdentity() identity: Identity,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
    @Req() request: Request,
  ): Promise<void> {
    if (!(await this.auth.revokeSession(identity, sessionId, metaOf(request)))) {
      throw new NotFoundException();
    }
  }

  /**
   * "Skip for now" on the first-sign-in password step (user decisions 2026-12-12): active staff and
   * students keep their temporary password until it expires and may use the app meanwhile. Only
   * records the choice (audited); the TemporaryPasswordGuard decides access. Anyone else (parents),
   * or an expired temporary password: 403 `password_change_required`. No temporary password: 204.
   */
  @Post('password/skip')
  @HttpCode(204)
  @AllowTemporaryPassword()
  async skipPasswordChange(
    @CurrentIdentity() identity: SignedInIdentity,
    @Req() request: Request,
  ): Promise<void> {
    if (!identity.mustChangePassword) {
      return;
    }
    const expiresAt = await this.credentials.temporaryPasswordExpiresAt(identity.userId);
    if (
      !expiresAt ||
      expiresAt.getTime() <= Date.now() ||
      !(await this.tenancy.mayKeepTemporaryPassword(identity.userId))
    ) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'password_change_required',
        'Set a new password to continue',
      );
    }
    await this.audit.record({
      action: 'account.password_change_skipped',
      actorUserId: identity.userId,
      category: 'security',
      sessionId: identity.sessionId,
      ip: metaOf(request).ip,
      newValue: { temporaryPasswordExpiresAt: expiresAt.toISOString() },
    });
  }

  /**
   * Replaces a temporary password (first sign-in or after a reset) with the user's own. Any other
   * password change needs step-up verification (OTP), not built yet: 501 `not_enabled`.
   */
  @Post('password')
  @HttpCode(204)
  @AllowTemporaryPassword()
  async changePassword(
    @CurrentIdentity() identity: Identity,
    @Body() body: ChangePasswordDto,
    @Req() request: Request,
  ): Promise<void> {
    const result = await this.credentials.changeTemporaryPassword(
      identity.userId,
      body.currentPassword,
      body.newPassword,
      identity.sessionId,
    );
    if (result === 'not_temporary') {
      await this.stepUp.require(identity.userId, 'password_change');
      return;
    }
    if (result === 'wrong_password') {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'wrong_password',
        'The current password is not correct',
      );
    }
    await this.audit.record({
      action: 'account.password_changed',
      actorUserId: identity.userId,
      category: 'security',
      sessionId: identity.sessionId,
      ip: metaOf(request).ip,
    });
  }
}
