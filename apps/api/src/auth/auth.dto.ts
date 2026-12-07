import { IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './password.service.js';

export class LoginDto {
  /** Phone (Indian numbers may omit +91) or email. */
  @IsString()
  @Length(3, 254)
  identifier!: string;

  @IsString()
  @Length(1, PASSWORD_MAX_LENGTH)
  password!: string;

  /** Shown in the device list, e.g. "Pixel 8". */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class OtpRequestDto {
  /** Mobile number; Indian numbers may omit +91. */
  @IsString()
  @Length(6, 20)
  phone!: string;
}

export class OtpVerifyDto {
  @IsString()
  @Length(6, 20)
  phone!: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code!: string;

  /** Shown in the device list, e.g. "Pixel 8". */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class RefreshDto {
  @IsString()
  @Length(1, 200)
  refreshToken!: string;
}

export class PasswordResetDto {
  @IsString()
  @Length(3, 254)
  identifier!: string;
}

export class ChangePasswordDto {
  @IsString()
  @Length(1, PASSWORD_MAX_LENGTH)
  currentPassword!: string;

  @IsString()
  @Length(PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH)
  newPassword!: string;
}

/** UI languages of the apps; the database CHECK on users.preferred_language allows the same. */
export const PREFERRED_LANGUAGES = ['en', 'hi', 'mr'] as const;

export class UpdatePreferencesDto {
  @IsIn(PREFERRED_LANGUAGES)
  preferredLanguage!: (typeof PREFERRED_LANGUAGES)[number];
}
