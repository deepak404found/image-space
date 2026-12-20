import convert from 'heic-convert';

export async function heicToJpeg(buffer: Buffer): Promise<Buffer> {
  const out = await convert({ buffer, format: 'JPEG', quality: 0.92 });
  return Buffer.from(out);
}
