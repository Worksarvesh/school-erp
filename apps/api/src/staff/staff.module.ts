import { Module } from '@nestjs/common';
import { AccountsModule } from '../auth/accounts.module.js';
import { UsersModule } from '../users/users.module.js';
import {
  StaffController,
  StaffDesignationsController,
  StaffDirectoryController,
} from './staff.controller.js';
import { StaffService } from './staff.service.js';

/** Staff records and designations. Owns `staff` and `staff_designations`. */
@Module({
  imports: [AccountsModule, UsersModule],
  controllers: [StaffDesignationsController, StaffDirectoryController, StaffController],
  providers: [StaffService],
  exports: [StaffService],
})
export class StaffModule {}
