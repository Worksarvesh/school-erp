import { HttpStatus } from '@nestjs/common';
import { ApiException } from '../common/errors.js';

export const LOGO_MAX_BYTES = 512 * 1024;
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const;

/** The real type of an image from its first bytes (magic numbers), or null. */
export function sniffImage(b: Buffer): (typeof LOGO_TYPES)[number] | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'image/png';
  }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (
    b.length >= 12 &&
    b.toString('latin1', 0, 4) === 'RIFF' &&
    b.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Checks an uploaded logo: a raw PNG, JPEG or WEBP body of at most 512 KB whose bytes really are
 * the declared type. Returns the content type and file extension to store it under.
 */
export function checkLogo(body: unknown, declared: string | undefined) {
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new ApiException(
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      'logo_type_not_allowed',
      'Send the logo as the request body with Content-Type image/png, image/jpeg or image/webp',
    );
  }
  if (body.length > LOGO_MAX_BYTES) {
    throw new ApiException(
      HttpStatus.PAYLOAD_TOO_LARGE,
      'logo_too_large',
      'The logo must be 512 KB or smaller',
    );
  }
  const type = sniffImage(body);
  if (!type || type !== declared?.split(';')[0]?.trim().toLowerCase()) {
    throw new ApiException(
      HttpStatus.UNSUPPORTED_MEDIA_TYPE,
      'logo_type_not_allowed',
      'The logo must be a PNG, JPEG or WEBP image',
    );
  }
  return { contentType: type, ext: EXT[type] };
}
