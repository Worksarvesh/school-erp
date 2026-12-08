import { Module } from '@nestjs/common';
import { IdentityModule } from '../auth/identity.module.js';
import { CurriculumController } from './curriculum.controller.js';
import { CurriculumService } from './curriculum.service.js';

/** Read-only textbook catalogue. Owns `curriculum_textbooks` and `curriculum_chapters`. */
@Module({
  imports: [IdentityModule],
  controllers: [CurriculumController],
  providers: [CurriculumService],
  exports: [CurriculumService],
})
export class CurriculumModule {}
