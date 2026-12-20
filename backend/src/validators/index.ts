import { env } from '../config/env.js';
import { laplacianVariance } from './blur.js';
import { detectFaces } from './face.js';
import { isTooSmall } from './size.js';
import { dHash } from './similarity.js';
import { RejectionReason } from './types.js';

export interface ImageAnalysis {
  reasons: RejectionReason[];
  phash: string;
  blurScore: number;
  faceCount: number;
  faceRatio: number;
}

/**
 * Run every content validator against the normalised preview JPEG and collect
 * all failures (not just the first) so users get complete feedback.
 * Similarity is checked separately because it needs the database.
 */
export async function analyzeImage(
  preview: Buffer,
  original: { sizeBytes: number; width: number; height: number },
): Promise<ImageAnalysis> {
  const reasons: RejectionReason[] = [];

  if (
    isTooSmall(original.sizeBytes, original.width, original.height, {
      minBytes: env.MIN_FILE_SIZE_KB * 1024,
      minDimension: env.MIN_DIMENSION_PX,
    })
  ) {
    reasons.push(RejectionReason.TOO_SMALL);
  }

  const faces = await detectFaces(preview, env.FACE_MIN_CONFIDENCE);
  if (faces.count === 0) reasons.push(RejectionReason.NO_FACE);
  if (faces.count > 1) reasons.push(RejectionReason.MULTIPLE_FACES);
  if (faces.count >= 1 && faces.largestRatio < env.MIN_FACE_RATIO) {
    reasons.push(RejectionReason.FACE_TOO_SMALL);
  }

  // Score blur on the face when we have exactly one; otherwise the whole frame.
  const region = faces.count === 1 ? faces.largestBox : undefined;
  const [blurScore, phash] = await Promise.all([laplacianVariance(preview, region), dHash(preview)]);
  if (blurScore < env.BLUR_THRESHOLD) reasons.push(RejectionReason.BLURRY);

  return { reasons, phash, blurScore, faceCount: faces.count, faceRatio: faces.largestRatio };
}

export { RejectionReason };
