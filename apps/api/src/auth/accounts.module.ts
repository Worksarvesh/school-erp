import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service.js';
import { PasswordService } from './password.service.js';

/** School-issued accounts, for the staff and students modules. */
@Module({
  providers: [AccountsService, PasswordService],
  exports: [AccountsService],
})
export class AccountsModule {}
