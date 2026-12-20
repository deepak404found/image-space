/** Dev tool: print raw validator metrics for images, to calibrate thresholds. Usage: tsx scripts/analyze.ts <files...> */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { laplacianVariance } from '../src/validators/blur.js';
import { detectFaces } from '../src/validators/face.js';
import { dHash } from '../src/validators/similarity.js';

for (const file of process.argv.slice(2)) {
  const buf = await readFile(file);
  const preview = await sharp(buf).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg().toBuffer();
  const meta = await sharp(buf).metadata();
  const faces = await detectFaces(preview, 0.5);
  const blurAll = await laplacianVariance(preview);
  const blurFace = faces.largestBox ? await laplacianVariance(preview, faces.largestBox) : NaN;
  console.log(
    file.split('/').pop()!.padEnd(22),
    `${meta.width}x${meta.height}`.padEnd(10),
    `faces=${faces.count} ratio=${faces.largestRatio.toFixed(3)}`,
    `blur(all)=${blurAll.toFixed(0)} blur(face)=${blurFace.toFixed(0)}`,
    `hash=${await dHash(preview)}`,
  );
}
