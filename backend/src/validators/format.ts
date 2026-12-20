import { fileTypeFromBuffer } from 'file-type';

export type SupportedFormat = 'jpeg' | 'png' | 'heic';

const MIME_TO_FORMAT: Record<string, SupportedFormat> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'image/heic-sequence': 'heic',
  'image/heif-sequence': 'heic',
};

/** Detect the real format from magic bytes — never trust the extension or client MIME type. */
export async function detectFormat(buffer: Buffer): Promise<SupportedFormat | null> {
  const type = await fileTypeFromBuffer(buffer);
  return (type && MIME_TO_FORMAT[type.mime]) ?? null;
}

export const FORMAT_MIME: Record<SupportedFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
};

export async function detectFormatFromFile(filePath: string): Promise<SupportedFormat | null> {
  const { fileTypeFromFile } = await import('file-type');
  const type = await fileTypeFromFile(filePath);
  return (type && MIME_TO_FORMAT[type.mime]) ?? null;
}
