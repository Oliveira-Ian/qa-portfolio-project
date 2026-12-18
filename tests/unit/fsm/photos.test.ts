import { describe, expect, it } from 'vitest';
import { detectPhotoType, signatureBase64, signatureWriteSchema } from '@oliveira/schemas';

describe('detectPhotoType', () => {
  it.each([
    ['a JPEG', [0xff, 0xd8, 0xff, 0xe0], 'image/jpeg'],
    ['a PNG', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'image/png'],
    ['a truncated PNG', [0x89, 0x50, 0x4e, 0x47], null],
    ['a GIF', [0x47, 0x49, 0x46, 0x38], null],
    ['an SVG or HTML page', [...Buffer.from('<svg onload=')], null],
    ['nothing', [], null],
  ])('%s', (_name, bytes, expected) => {
    expect(detectPhotoType(Uint8Array.from(bytes))).toBe(expected);
  });
});

describe("the customer's signature", () => {
  const image = 'data:image/png;base64,AAAA';
  const empty = { signerName: '', signerDocument: '', image: '', missingReason: '' };
  const pathsOf = (values: typeof empty) =>
    signatureWriteSchema.safeParse(values).error?.issues.map((issue) => issue.path[0]) ?? [];

  it('needs who signed and the drawing', () => {
    expect(pathsOf(empty)).toEqual(['signerName', 'image']);
    expect(pathsOf({ ...empty, signerName: 'Ana', image })).toEqual([]);
  });

  it('or the reason there is none', () => {
    expect(pathsOf({ ...empty, missingReason: 'Nobody on site' })).toEqual([]);
    expect(pathsOf({ ...empty, missingReason: '   ' })).toEqual(['signerName', 'image']);
  });

  it('takes a PNG drawing only', () => {
    expect(
      pathsOf({ ...empty, signerName: 'Ana', image: 'data:image/svg+xml;base64,AAAA' }),
    ).toEqual(['image']);
    expect(signatureBase64(image)).toBe('AAAA');
  });
});
