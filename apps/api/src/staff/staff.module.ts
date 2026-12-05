import { Module } from '@nestjs/common';
import { AccountsModule } from '../auth/accounts.module.js';
import { UsersModule } from '../users/users.module.js';
import { AssignmentsService } from './assignments.service.js';
import {
  StaffController,
  StaffDesignationsController,
  StaffDirectoryController,
  TeacherAssignmentsController,
} from './staff.controller.js';
import { StaffService } from './staff.service.js';

/**
 * Staff records, designations and teacher assignments. Owns `staff`, `staff_designations`,
 * `staff_subjects` and `teacher_assignments`.
 */
@Module({
  imports: [AccountsModule, UsersModule],
  controllers: [
    StaffDesignationsController,
    StaffDirectoryController,
    TeacherAssignmentsController,
    StaffController,
  ],
  providers: [StaffService, AssignmentsService],
  exports: [StaffService, AssignmentsService],
})
export class StaffModule {}
