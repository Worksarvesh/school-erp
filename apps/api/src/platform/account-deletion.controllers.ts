import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { metaOf } from '../auth/auth.controller.js';
import { AuthenticatedGuard, CurrentIdentity } from '../auth/authenticated.guard.js';
import type { Identity } from '../auth/identity.js';
import {
  CompleteDeletionRequestDto,
  ListDeletionRequestsQuery,
  MyDeletionRequestDto,
  WebDeletionRequestDto,
} from './account-deletion.dto.js';
import { AccountDeletionService } from './account-deletion.service.js';
import {
  CurrentPlatformStaff,
  PlatformController,
  type PlatformStaffContext,
  RequirePlatformRole,
} from './platform.guard.js';

const HOUR = 3_600_000;

/** POST /v1/me/deletion-request: the signed-in user asks for their account to be deleted. */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me/deletion-request')
@UseGuards(AuthenticatedGuard, ThrottlerGuard)
export class MyDeletionRequestController {
  constructor(private readonly deletion: AccountDeletionService) {}

  @Post()
  @HttpCode(200)
  // Per IP: staff-web forwards every staff request from its own address, so the cap is loose;
  // an open request is returned again, so repeats never add rows.
  @Throttle({ auth: { limit: 60, ttl: HOUR }, 'auth-ip': { limit: 120, ttl: HOUR } })
  request(
    @CurrentIdentity() identity: Identity,
    @Body() body: MyDeletionRequestDto,
    @Req() request: Request,
  ) {
    return this.deletion.requestOwn(
      identity.userId,
      identity.sessionId,
      body.note,
      metaOf(request).ip,
    );
  }
}

/** POST /v1/account-deletion-requests: the public web form (no sign-in, no account lookup). */
@ApiTags('account-deletion')
@Controller('account-deletion-requests')
@UseGuards(ThrottlerGuard)
export class WebDeletionRequestController {
  constructor(private readonly deletion: AccountDeletionService) {}

  @Post()
  @HttpCode(202)
  @Throttle({ auth: { limit: 3, ttl: HOUR }, 'auth-ip': { limit: 10, ttl: HOUR } })
  request(@Body() body: WebDeletionRequestDto, @Req() request: Request) {
    return this.deletion.requestFromWeb(body.contact, body.note, metaOf(request).ip);
  }
}

/** /v1/platform/account-deletion-requests: the Super Admin's queue. */
@ApiTags('platform')
@ApiBearerAuth()
@PlatformController('account-deletion-requests')
@RequirePlatformRole('super_admin')
export class PlatformDeletionRequestsController {
  constructor(private readonly deletion: AccountDeletionService) {}

  @Get()
  list(
    @CurrentPlatformStaff() staff: PlatformStaffContext,
    @Query() query: ListDeletionRequestsQuery,
  ) {
    return this.deletion.list(staff, query);
  }

  @Post(':requestId/complete')
  @HttpCode(200)
  complete(
    @CurrentPlatformStaff() staff: PlatformStaffContext,
    @Param('requestId', new ParseUUIDPipe()) requestId: string,
    @Body() body: CompleteDeletionRequestDto,
    @Req() request: Request,
  ) {
    return this.deletion.complete(staff, requestId, body.userId, metaOf(request).ip);
  }
}
