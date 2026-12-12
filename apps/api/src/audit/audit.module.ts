import { Global, Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuditLogsController } from './audit-logs.controller.js';
import { AuditService } from './audit.service.js';

/** Global: every module records sensitive actions. Owns `audit_logs`; read-only listing per school. */
@Global()
@Module({
  imports: [UsersModule],
  controllers: [AuditLogsController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
