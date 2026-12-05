import { Controller, Get, HttpStatus, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthenticatedGuard } from '../auth/authenticated.guard.js';
import { ApiException } from '../common/errors.js';
import {
  DistrictParam,
  SchoolDirectorySearchQuery,
  StateCodeParam,
} from './school-directory.dto.js';
import { normalizeName, SchoolDirectoryService } from './school-directory.service.js';

/** Searches per IP per minute (typeahead-friendly). In memory, like the auth limit; Redis later. */
export const DIRECTORY_SEARCH_LIMIT_PER_MINUTE = 60;

/**
 * GET /v1/school-directory: the national UDISE school directory, read-only, for any signed-in
 * user (like GET /v1/directory/schools). Not tenant data, so no /schools/:schoolId prefix.
 */
@ApiTags('school-directory')
@ApiBearerAuth()
@Controller('school-directory')
@UseGuards(AuthenticatedGuard)
export class SchoolDirectoryController {
  constructor(private readonly directory: SchoolDirectoryService) {}

  @Get()
  @UseGuards(ThrottlerGuard)
  @Throttle({ auth: { limit: DIRECTORY_SEARCH_LIMIT_PER_MINUTE, ttl: 60_000 } })
  search(@Query() query: SchoolDirectorySearchQuery) {
    // Never scan the whole table: a name or a state must narrow it first.
    if (query.q === undefined && query.stateCode === undefined) {
      throw new ApiException(HttpStatus.BAD_REQUEST, 'validation_failed', 'Give q or stateCode');
    }
    if (query.q !== undefined) {
      // Inside one district 2 characters ("jd") are few enough rows; nationally they are not.
      const min = query.stateCode !== undefined && query.district !== undefined ? 2 : 3;
      if (normalizeName(query.q).length < min) {
        throw new ApiException(
          HttpStatus.BAD_REQUEST,
          'validation_failed',
          `q needs at least ${min} letters or digits`,
        );
      }
    }
    return this.directory.search(query);
  }

  // Declared before :udiseCode so "states" is not taken for a UDISE code.
  @Get('states')
  async states() {
    return { items: await this.directory.listStates() };
  }

  @Get('states/:stateCode/districts')
  async districts(@Param() params: StateCodeParam) {
    return { items: await this.directory.listDistricts(params.stateCode) };
  }

  @Get('states/:stateCode/districts/:district/blocks')
  async blocks(@Param() params: DistrictParam) {
    return { items: await this.directory.listBlocks(params.stateCode, params.district) };
  }

  @Get(':udiseCode')
  findOne(@Param('udiseCode') udiseCode: string) {
    return this.directory.findOne(udiseCode);
  }
}
