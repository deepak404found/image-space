import { describe, expect, it } from 'vitest';
import { canPreviewLocally, validateFile } from './validateFile';

const file = (name: string, type: string, size = 1024) =>
  new File([new Uint8Array(size)], name, { type });

describe('validateFile', () => {
  it.each([
    ['photo.jpg', 'image/jpeg'],
    ['photo.JPEG', 'image/jpeg'],
    ['photo.png', 'image/png'],
    ['photo.heic', 'image/heic'],
    ['photo.heic', ''], // some browsers omit HEIC mime type
  ])('accepts %s (%s)', (name, type) => {
    expect(validateFile(file(name, type))).toBeNull();
  });

  it.each([
    ['anim.gif', 'image/gif'],
    ['pic.webp', 'image/webp'],
    ['doc.pdf', 'application/pdf'],
    ['fake.jpg', 'application/pdf'], // extension contradicted by mime
    ['noext', ''],
  ])('rejects %s (%s)', (name, type) => {
    expect(validateFile(file(name, type))).toBe('UNSUPPORTED_FORMAT');
  });

  it('rejects empty files', () => {
    expect(validateFile(file('a.jpg', 'image/jpeg', 0))).toBe('EMPTY_FILE');
  });

  it('rejects files over 120MB', () => {
    const big = file('a.jpg', 'image/jpeg', 1);
    Object.defineProperty(big, 'size', { value: 121 * 1024 * 1024 });
    expect(validateFile(big)).toBe('FILE_TOO_LARGE');
  });

  it('only previews browser-renderable formats locally', () => {
    expect(canPreviewLocally(file('a.png', 'image/png'))).toBe(true);
    expect(canPreviewLocally(file('a.heic', 'image/heic'))).toBe(false);
  });
});
