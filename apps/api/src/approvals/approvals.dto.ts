import { IsIn, IsObject, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { ApprovalStatus, ApprovalType } from '../generated/prisma/enums.js';

export const APPROVAL_TYPES = Object.values(ApprovalType);
export const APPROVAL_STATUSES = Object.values(ApprovalStatus);

const NOT_BLANK = /\S/;

export class CreateApprovalDto {
  @IsIn(APPROVAL_TYPES)
  type!: ApprovalType;

  /** What the screens show as the request's name, e.g. "Teacher addition". */
  @IsString()
  @Length(1, 160)
  @Matches(NOT_BLANK, { message: 'title must not be blank' })
  title!: string;

  /** e.g. "Science department", "Class 8, sections A–C". */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  scope?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  detail?: string;

  /** Type-specific data (see approvals.payloads.ts). */
  @IsObject()
  payload!: Record<string, unknown>;
}

export class ListApprovalsQuery {
  @IsOptional()
  @IsIn(APPROVAL_STATUSES)
  status?: ApprovalStatus;
}

export class ApproveDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RejectDto {
  /** Required: the requester sees it. */
  @IsString()
  @Length(1, 500)
  @Matches(NOT_BLANK, { message: 'reason must not be blank' })
  reason!: string;
}
