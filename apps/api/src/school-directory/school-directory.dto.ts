import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Matches, Max, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SchoolDirectorySearchQuery {
  /**
   * Words of the school name, in any order; case, punctuation and spaces inside a word are ignored.
   * At least 3 letters or digits, or 2 with stateCode and district (checked by the controller).
   */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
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

  /** Exact block name, as returned by .../districts/:district/blocks. */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  block?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  /** `nextCursor` from the previous page of the same search (opaque). */
  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]_\d+(?:\.\d+)?(?:e-\d+)?_)?[A-Za-z0-9]{1,32}$/)
  cursor?: string;
}

export class StateCodeParam {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(32767)
  stateCode!: number;
}

export class DistrictParam extends StateCodeParam {
  @IsString()
  @Length(1, 100)
  district!: string;
}
