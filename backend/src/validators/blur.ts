import sharp from 'sharp';

export interface Region {
  left: number;
  top: number;
  width: number;
  height: number;
}

const ANALYSIS_SIZE = 512;

/**
 * Variance of the Laplacian on a greyscale, size-normalised image.
 * Sharp images have strong edges → high variance; blurry ones → low variance.
 * When a face region is given, only that region is scored ("blurry face").
 */
export async function laplacianVariance(image: Buffer, region?: Region): Promise<number> {
  let pipeline = sharp(image).greyscale();
  if (region) pipeline = pipeline.extract(region);
  const { data, info } = await pipeline
    .resize(ANALYSIS_SIZE, ANALYSIS_SIZE, { fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: w, height: h } = info;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = data[i - w] + data[i + w] + data[i - 1] + data[i + 1] - 4 * data[i];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  if (n === 0) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}
