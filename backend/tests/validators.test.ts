import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { laplacianVariance } from '../src/validators/blur.js';
import { detectFormat } from '../src/validators/format.js';
import { isTooSmall } from '../src/validators/size.js';
import { dHash, hammingDistance } from '../src/validators/similarity.js';
import { noiseJpeg, sceneJpeg, solidJpeg, solidPng } from './helpers.js';

describe('format detection (magic bytes)', () => {
  it('detects jpeg and png', async () => {
    expect(await detectFormat(await solidJpeg(10, 10))).toBe('jpeg');
    expect(await detectFormat(await solidPng(10, 10))).toBe('png');
  });

  it('rejects gif, webp and plain text regardless of name', async () => {
    const gif = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#000' } }).gif().toBuffer();
    const webp = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#000' } }).webp().toBuffer();
    expect(await detectFormat(gif)).toBeNull();
    expect(await detectFormat(webp)).toBeNull();
    expect(await detectFormat(Buffer.from('not an image, just text pretending to be .jpg'))).toBeNull();
  });
});

describe('size rule', () => {
  const rules = { minBytes: 20 * 1024, minDimension: 512 };
  it('rejects low resolution on the shortest side', () => {
    expect(isTooSmall(1_000_000, 2000, 400, rules)).toBe(true);
  });
  it('rejects tiny byte size', () => {
    expect(isTooSmall(5_000, 1024, 1024, rules)).toBe(true);
  });
  it('accepts adequate images', () => {
    expect(isTooSmall(500_000, 1024, 768, rules)).toBe(false);
  });
});

describe('blur (variance of Laplacian)', () => {
  it('scores a blurred copy far lower than the sharp original', async () => {
    const sharpImg = await noiseJpeg(600, 600);
    const blurred = await sharp(sharpImg).blur(8).jpeg().toBuffer();
    const a = await laplacianVariance(sharpImg);
    const b = await laplacianVariance(blurred);
    expect(a).toBeGreaterThan(1000);
    expect(b).toBeLessThan(50);
  });

  it('can score a sub-region', async () => {
    const score = await laplacianVariance(await noiseJpeg(600, 600), { left: 10, top: 10, width: 100, height: 100 });
    expect(score).toBeGreaterThan(1000);
  });
});

describe('similarity (dHash)', () => {
  it('near-duplicates (resized + re-encoded + brightened) are within threshold', async () => {
    const base = await sceneJpeg(0);
    const variant = await sharp(base).resize(1000).modulate({ brightness: 1.1 }).jpeg({ quality: 60 }).toBuffer();
    expect(hammingDistance(await dHash(base), await dHash(variant))).toBeLessThanOrEqual(10);
  });

  it('different images are far apart', async () => {
    const a = await sceneJpeg(0);
    const b = await sceneJpeg(1);
    expect(hammingDistance(await dHash(a), await dHash(b))).toBeGreaterThan(10);
  });

  it('hamming distance basics', () => {
    expect(hammingDistance('0000000000000000', '0000000000000000')).toBe(0);
    expect(hammingDistance('0000000000000000', 'ffffffffffffffff')).toBe(64);
    expect(hammingDistance('0000000000000001', '0000000000000003')).toBe(1);
  });
});
