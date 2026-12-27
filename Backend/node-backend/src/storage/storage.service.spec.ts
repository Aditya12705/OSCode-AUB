import {
  buildObjectKey,
  buildPublicUrl,
  ImageFile,
  MAX_IMAGE_SIZE_BYTES,
  validateImageFile,
} from './storage.service.js';

function file(
  mimetype: string,
  buffer: Buffer,
  size = buffer.length,
): ImageFile {
  return { mimetype, buffer, size };
}

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0, 0, 0, 0]),
  Buffer.from('WEBP'),
]);

describe('storage validation', () => {
  it('accepts JPEG, PNG and WebP with matching magic bytes', () => {
    expect(validateImageFile(file('image/jpeg', JPEG)).extension).toBe('.jpg');
    expect(validateImageFile(file('IMAGE/PNG', PNG)).extension).toBe('.png');
    expect(validateImageFile(file('image/webp', WEBP)).extension).toBe('.webp');
  });

  it('rejects mismatched content and unsupported types', () => {
    expect(() => validateImageFile(file('image/png', JPEG))).toThrow(
      expect.objectContaining({ status: 400, code: 'INVALID_PROFILE_IMAGE' }),
    );
    expect(() => validateImageFile(file('image/gif', JPEG))).toThrow(
      expect.objectContaining({ status: 400, code: 'INVALID_PROFILE_IMAGE' }),
    );
  });

  it('rejects missing or oversized images', () => {
    expect(() => validateImageFile(undefined)).toThrow(
      expect.objectContaining({ status: 400, code: 'INVALID_PROFILE_IMAGE' }),
    );
    expect(() =>
      validateImageFile(file('image/jpeg', JPEG, MAX_IMAGE_SIZE_BYTES + 1)),
    ).toThrow(
      expect.objectContaining({ status: 413, code: 'INVALID_PROFILE_IMAGE' }),
    );
  });

  it('builds object keys under the expected prefix', () => {
    expect(buildObjectKey('team-members/12', '.jpg', 'abc')).toBe(
      'team-members/12/abc.jpg',
    );
  });

  it('builds encoded public URLs', () => {
    expect(
      buildPublicUrl(
        'https://storage.test/',
        'bucket',
        'team-members/12/a b.jpg',
      ),
    ).toBe('https://storage.test/bucket/team-members/12/a%20b.jpg');
  });
});
