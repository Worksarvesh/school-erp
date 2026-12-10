import { HttpStatus } from '@nestjs/common';
import {
  BOARD_STATES,
  type BoardState,
  MINORITY_STATUSES,
  type MinorityStatus,
  SCHOOL_BOARDS,
  type SchoolBoard,
} from '../common/mediums.js';
import { IsIn, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { ApiException } from '../common/errors.js';

/** PUT /v1/schools/:schoolId/profile: replaces the whole profile. */
export class SaveSchoolProfileDto {
  @IsIn(SCHOOL_BOARDS)
  board!: SchoolBoard;

  /** Required when board is state_board (V1: Maharashtra only). */
  @ValidateIf((_o, v) => v !== null && v !== undefined)
  @IsIn(BOARD_STATES)
  boardState?: BoardState | null;

  /** Required when board is other, e.g. "IB", "Cambridge". */
  @ValidateIf((_o, v) => v !== null && v !== undefined)
  @IsString()
  @Length(1, 80)
  boardOther?: string | null;

  @IsIn(MINORITY_STATUSES)
  minorityStatus!: MinorityStatus;

  /** e.g. "Gujarati", "Sindhi". Only with a linguistic or religious minority status. */
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Length(1, 80)
  minorityDetail?: string | null;
}

export const PROFILE_SELECT = {
  board: true,
  boardState: true,
  boardOther: true,
  minorityStatus: true,
  minorityDetail: true,
} as const;

export interface SchoolProfile {
  board: SchoolBoard;
  boardState: BoardState | null;
  boardOther: string | null;
  minorityStatus: MinorityStatus;
  minorityDetail: string | null;
}

const invalid = (message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, 'invalid_profile', message);

/** The profile rules (the migration's CHECKs say the same): returns the values to store. */
export function normalizeProfile(dto: SaveSchoolProfileDto): SchoolProfile {
  const boardOther = dto.boardOther?.trim() || null;
  const minorityDetail = dto.minorityDetail?.trim() || null;
  const boardState = dto.boardState ?? null;
  if ((dto.board === 'state_board') !== (boardState !== null)) {
    throw invalid('A state board needs boardState, and only a state board has one');
  }
  if ((dto.board === 'other') !== (boardOther !== null)) {
    throw invalid('Board "other" needs boardOther, and only that board has one');
  }
  if (dto.minorityStatus === 'none' && minorityDetail !== null) {
    throw invalid('minorityDetail is only for a linguistic or religious minority');
  }
  return {
    board: dto.board,
    boardState,
    boardOther,
    minorityStatus: dto.minorityStatus,
    minorityDetail,
  };
}
