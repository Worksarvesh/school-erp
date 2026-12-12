import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

/** In-app request: an optional note for the team. */
export class MyDeletionRequestDto {
  @IsOptional()
  @IsString()
  @Length(0, 500)
  note?: string;
}

/** Public web form: how to reach the person (username, mobile or email, as typed) and a note. */
export class WebDeletionRequestDto {
  @IsString()
  @Length(3, 254)
  contact!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  note?: string;
}

export class ListDeletionRequestsQuery {
  @IsOptional()
  @IsIn(['pending', 'completed', 'closed'])
  status: 'pending' | 'completed' | 'closed' = 'pending';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;

  /** `nextCursor` from the previous page (oldest first). */
  @IsOptional()
  @IsUUID()
  cursor?: string;
}

/**
 * Closing a request. For a web request, `userId` is the account the Super Admin matched to the
 * contact; without it the request is closed with no erasure (no account found).
 */
export class CompleteDeletionRequestDto {
  @IsOptional()
  @IsUUID()
  userId?: string;
}
