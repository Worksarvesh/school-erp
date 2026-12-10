import { checkLogo, sniffImage } from './school-logo.js';

const PNG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const WEBP = Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1');

describe('school logo checks', () => {
  it('knows PNG, JPEG and WEBP by their bytes only', () => {
    expect(sniffImage(PNG)).toBe('image/png');
    expect(sniffImage(JPEG)).toBe('image/jpeg');
    expect(sniffImage(WEBP)).toBe('image/webp');
    expect(sniffImage(Buffer.from('GIF89a'))).toBeNull();
    expect(sniffImage(Buffer.from('RIFF\0\0\0\0WAVE', 'latin1'))).toBeNull();
    expect(sniffImage(Buffer.alloc(0))).toBeNull();
  });

  it('accepts a matching type (parameters ignored) and returns the extension', () => {
    expect(checkLogo(PNG, 'image/png')).toEqual({ contentType: 'image/png', ext: 'png' });
    expect(checkLogo(JPEG, 'image/jpeg; charset=x')).toEqual({
      contentType: 'image/jpeg',
      ext: 'jpg',
    });
  });

  it('refuses a non-buffer body, a mismatched type and more than 512 KB', () => {
    expect(() => checkLogo({}, 'application/json')).toThrow(/Content-Type/);
    expect(() => checkLogo(JPEG, 'image/png')).toThrow(/PNG, JPEG or WEBP/);
    expect(() => checkLogo(Buffer.concat([PNG, Buffer.alloc(512 * 1024)]), 'image/png')).toThrow(
      /512 KB/,
    );
  });
});
