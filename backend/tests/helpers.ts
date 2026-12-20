import sharp from 'sharp';

/** Random-noise image: high-frequency detail → very sharp, unique hash. */
export async function noiseJpeg(width = 800, height = 800, seed = 1): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  let s = seed;
  for (let i = 0; i < raw.length; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    raw[i] = s & 0xff;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}

export const solidJpeg = (width: number, height: number, color = '#88aacc') =>
  sharp({ create: { width, height, channels: 3, background: color } }).jpeg().toBuffer();

export const solidPng = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 4, background: '#ff0000' } }).png().toBuffer();

export const randomSession = () => `test-${crypto.randomUUID()}`;

/** Structured scene (gradient + shapes) — realistic input for perceptual hashing. */
export const sceneJpeg = (variant = 0) =>
  sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400">
      <defs><linearGradient id="g"><stop offset="0" stop-color="#${variant ? '203040' : '304050'}"/><stop offset="1" stop-color="#e0d0b0"/></linearGradient></defs>
      <rect width="600" height="400" fill="url(#g)"/>
      <circle cx="${variant ? 450 : 180}" cy="200" r="110" fill="#c0603a"/>
      <rect x="${variant ? 60 : 380}" y="${variant ? 40 : 240}" width="160" height="120" fill="#1a1a1a"/>
    </svg>`),
  )
    .jpeg()
    .toBuffer();
