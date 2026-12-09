import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { StaffModule } from '../staff/staff.module.js';
import { StudentsModule } from '../students/students.module.js';
import { NoticesController } from './notices.controller.js';
import { NoticesService } from './notices.service.js';

/** School notices. Owns `notices` and `notice_sections`. */
@Module({
  imports: [AcademicsModule, StaffModule, StudentsModule],
  controllers: [NoticesController],
  providers: [NoticesService],
})
export class NoticesModule {}
