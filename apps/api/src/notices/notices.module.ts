import { Module } from '@nestjs/common';
import { StudentsModule } from '../students/students.module.js';
import { NoticesController } from './notices.controller.js';
import { NoticesService } from './notices.service.js';

/** School notices. Owns `notices` and `notice_sections`. */
@Module({
  imports: [StudentsModule],
  controllers: [NoticesController],
  providers: [NoticesService],
})
export class NoticesModule {}
