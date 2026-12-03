import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SchoolDirectorySearchQuery {
  /** Part of the school name (case-insensitive). At least 3 characters, so the trigram index applies. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(3, 100)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(32767)
  stateCode?: number;

  /** Exact district name, as returned by /states/:stateCode/districts. */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  district?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  /** `nextCursor` from the previous page (the last UDISE code). */
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9]{1,32}$/)
  cursor?: string;
}

export class StateCodeParam {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(32767)
  stateCode!: number;
}
