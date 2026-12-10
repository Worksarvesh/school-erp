import { Module } from '@nestjs/common';
import { AcademicsModule } from '../academics/academics.module.js';
import { AccountsModule } from '../auth/accounts.module.js';
import { UsersModule } from '../users/users.module.js';
import { StudentMeController } from './student-me.controller.js';
import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';

/** Students and enrollments. Owns `students` and `student_enrollments`. */
@Module({
  imports: [AccountsModule, UsersModule, AcademicsModule],
  controllers: [StudentsController, StudentMeController],
  providers: [StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}
