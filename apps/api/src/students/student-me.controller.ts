import { Controller, Get, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedGuard, CurrentIdentity } from '../auth/authenticated.guard.js';
import type { Identity } from '../auth/identity.js';
import { ApiException } from '../common/errors.js';
import { StudentsService } from './students.service.js';

/**
 * Student App: the signed-in student's own record (GET /v1/me/student). Its school id is the one
 * the student-side school routes take, e.g. GET /v1/schools/:schoolId/my-syllabi.
 */
@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
@UseGuards(AuthenticatedGuard)
export class StudentMeController {
  constructor(private readonly students: StudentsService) {}

  @Get('student')
  async student(@CurrentIdentity() identity: Identity) {
    const student = await this.students.myStudentProfile(identity.userId);
    if (!student) {
      throw new ApiException(
        HttpStatus.NOT_FOUND,
        'not_found',
        'No student profile for this account',
      );
    }
    return { student };
  }
}
