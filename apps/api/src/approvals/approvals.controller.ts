import { Body, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../tenancy/require-permission.decorator.js';
import { CurrentTenant, SchoolController } from '../tenancy/school-controller.decorator.js';
import type { TenantContext } from '../tenancy/tenant-request.js';
import { ApproveDto, CreateApprovalDto, ListApprovalsQuery, RejectDto } from './approvals.dto.js';
import { ApprovalsService } from './approvals.service.js';

const id = new ParseUUIDPipe();

/** /v1/schools/:schoolId/approvals */
@ApiTags('approvals')
@ApiBearerAuth()
@SchoolController('approvals')
export class ApprovalsController {
  constructor(private readonly approvals: ApprovalsService) {}

  @Post()
  @RequirePermission('approvals.request')
  create(@CurrentTenant() tenant: TenantContext, @Body() body: CreateApprovalDto) {
    return this.approvals.create(tenant, body);
  }

  /** Requests the caller may decide (Vice Principal, Principal). `?status=pending` for the queue. */
  @Get()
  @RequirePermission('approvals.decide')
  list(@CurrentTenant() tenant: TenantContext, @Query() query: ListApprovalsQuery) {
    return this.approvals.listForApprover(tenant, query);
  }

  /**
   * Principal / Vice Principal: requests to decide in this school and in every Admin workspace
   * under it where the caller is an approver. Each item has `school`; decide it at
   * /v1/schools/{item.school.id}/approvals/{id}/approve or /reject.
   */
  @Get('inbox')
  @RequirePermission('approvals.decide')
  inbox(@CurrentTenant() tenant: TenantContext, @Query() query: ListApprovalsQuery) {
    return this.approvals.inbox(tenant, query);
  }

  @Get('mine')
  @RequirePermission('approvals.request')
  mine(@CurrentTenant() tenant: TenantContext) {
    return this.approvals.listMine(tenant);
  }

  @Get(':requestId')
  @RequirePermission('approvals.request')
  get(@CurrentTenant() tenant: TenantContext, @Param('requestId', id) requestId: string) {
    return this.approvals.get(tenant, requestId);
  }

  @Post(':requestId/approve')
  @HttpCode(200)
  @RequirePermission('approvals.decide')
  approve(
    @CurrentTenant() tenant: TenantContext,
    @Param('requestId', id) requestId: string,
    @Body() body: ApproveDto,
  ) {
    return this.approvals.approve(tenant, requestId, body.note);
  }

  @Post(':requestId/reject')
  @HttpCode(200)
  @RequirePermission('approvals.decide')
  reject(
    @CurrentTenant() tenant: TenantContext,
    @Param('requestId', id) requestId: string,
    @Body() body: RejectDto,
  ) {
    return this.approvals.reject(tenant, requestId, body.reason);
  }

  @Post(':requestId/cancel')
  @HttpCode(200)
  @RequirePermission('approvals.request')
  cancel(@CurrentTenant() tenant: TenantContext, @Param('requestId', id) requestId: string) {
    return this.approvals.cancel(tenant, requestId);
  }

  /** One-time sign-in details for the account an approved staff or student request created. */
  @Post(':requestId/credentials')
  @HttpCode(200)
  @RequirePermission('approvals.request')
  credentials(@CurrentTenant() tenant: TenantContext, @Param('requestId', id) requestId: string) {
    return this.approvals.credentials(tenant, requestId);
  }
}
