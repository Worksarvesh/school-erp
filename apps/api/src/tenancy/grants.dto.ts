import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator';

export class CreateGrantDto {
  /** The staff member's user id (`userId` on a staff record). */
  @IsUUID()
  userId!: string;

  /** A grantable key, e.g. inventory.manage (GET /permission-grants lists them). */
  @IsString()
  @Length(1, 60)
  permission!: string;

  @IsOptional()
  @IsString()
  @Length(1, 300)
  reason?: string;
}

export class RevokeGrantDto {
  @IsOptional()
  @IsString()
  @Length(1, 300)
  @Matches(/\S/, { message: 'reason must not be blank' })
  reason?: string;
}

export class ListGrantsQuery {
  @IsOptional()
  @IsUUID()
  userId?: string;

  /** true: revoked grants too (history). Default: open grants only. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  includeRevoked?: boolean;
}
