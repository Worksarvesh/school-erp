import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { AuditModule } from '../generated/prisma/enums.js';

const MODULES = Object.values(AuditModule);

/** GET /audit-logs: newest first, one module or all, cursor pages. */
export class ListAuditLogsQuery {
  @IsOptional()
  @IsIn(MODULES)
  module?: AuditModule;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;

  /** `nextCursor` from the previous page (the last entry's id). */
  @IsOptional()
  @IsUUID()
  cursor?: string;
}
