import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { VerificationStatus } from '../generated/prisma/enums.js';

const PIN_CODE = /^[1-9][0-9]{5}$/;

/**
 * A principal's claim: exactly one of `schoolId` (a school on the platform), `udiseCode` (a school
 * from the national UDISE directory) or the three "school not listed" fields. The service rejects
 * any other combination.
 */
export class SubmitVerificationRequestDto {
  @IsString()
  @Length(2, 100)
  principalName!: string;

  @IsOptional()
  @IsUUID()
  schoolId?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9]{1,32}$/, { message: 'udiseCode must be a UDISE code' })
  udiseCode?: string;

  @IsOptional()
  @IsString()
  @Length(2, 200)
  proposedName?: string;

  @IsOptional()
  @IsString()
  @Length(5, 500)
  proposedAddress?: string;

  @IsOptional()
  @Matches(PIN_CODE, { message: 'proposedPinCode must be a 6-digit PIN code' })
  proposedPinCode?: string;

  /** Resubmission: the caller's own rejected request. */
  @IsOptional()
  @IsUUID()
  previousRequestId?: string;
}

export class RejectVerificationRequestDto {
  /** Shown to the principal; at least 10 characters after trimming (checked by the service). */
  @IsString()
  @Length(10, 1000)
  reason!: string;
}

export class ListVerificationRequestsQuery {
  @IsOptional()
  @IsIn(Object.values(VerificationStatus))
  status: VerificationStatus = 'pending';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;

  /** `oldest` first (the default: work the queue in arrival order) or `newest` first. */
  @IsOptional()
  @IsIn(['oldest', 'newest'])
  order: 'oldest' | 'newest' = 'oldest';

  /** `nextCursor` from the previous page. */
  @IsOptional()
  @IsUUID()
  cursor?: string;
}

export class AddDirectorySchoolDto {
  @IsString()
  @Length(2, 200)
  name!: string;

  @IsOptional()
  @IsString()
  @Length(2, 100)
  city?: string;

  @IsOptional()
  @Matches(PIN_CODE, { message: 'pinCode must be a 6-digit PIN code' })
  pinCode?: string;

  @IsOptional()
  @IsString()
  @Length(5, 500)
  addressLine?: string;
}
