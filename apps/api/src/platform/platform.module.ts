import { Module } from '@nestjs/common';
import { IdentityModule } from '../auth/identity.module.js';
import { SchoolDirectoryModule } from '../school-directory/school-directory.module.js';
import { UsersModule } from '../users/users.module.js';
import {
  MyDeletionRequestController,
  PlatformDeletionRequestsController,
  WebDeletionRequestController,
} from './account-deletion.controllers.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { PlatformGuard } from './platform.guard.js';
import { PlatformStaffService } from './platform-staff.service.js';
import {
  MyVerificationRequestsController,
  PlatformMeController,
  PlatformSchoolsController,
  PlatformVerificationRequestsController,
} from './verification.controllers.js';
import { VerificationRequestsService } from './verification-requests.service.js';

/**
 * Company staff path and principal verification. Owns `platform_staff` and
 * `school_verification_requests` and
 * `account_deletion_requests`; reaches schools and memberships only through TenancyService.
 */
@Module({
  imports: [IdentityModule, UsersModule, SchoolDirectoryModule],
  controllers: [
    MyVerificationRequestsController,
    PlatformMeController,
    PlatformVerificationRequestsController,
    PlatformSchoolsController,
    MyDeletionRequestController,
    WebDeletionRequestController,
    PlatformDeletionRequestsController,
  ],
  providers: [
    PlatformStaffService,
    PlatformGuard,
    VerificationRequestsService,
    AccountDeletionService,
  ],
})
export class PlatformModule {}
