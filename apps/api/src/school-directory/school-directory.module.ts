import { Module } from '@nestjs/common';
import { IdentityModule } from '../auth/identity.module.js';
import { SchoolDirectoryController } from './school-directory.controller.js';
import { SchoolDirectoryService } from './school-directory.service.js';

/**
 * Read-only national UDISE school directory. Owns the `school_directory` table; other modules use
 * SchoolDirectoryService (principal registration validates UDISE codes through it).
 */
@Module({
  imports: [IdentityModule],
  controllers: [SchoolDirectoryController],
  providers: [SchoolDirectoryService],
  exports: [SchoolDirectoryService],
})
export class SchoolDirectoryModule {}
