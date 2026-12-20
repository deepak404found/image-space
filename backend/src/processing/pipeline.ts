import sharp from 'sharp';
import { ImageStatus, Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';
import { storage } from '../services/storage/index.js';
import { analyzeImage, RejectionReason } from '../validators/index.js';
import { heicToJpeg } from './heic.js';
import { JobQueue } from './queue.js';

/** Guard against decompression bombs (~100 MP). */
const MAX_INPUT_PIXELS = 100_000_000;
const PREVIEW_MAX = 1600;

export const previewKeyFor = (id: string) => `previews/${id}.jpg`;

export async function processImage(id: string): Promise<void> {
  const claimed = await prisma.image.updateMany({
    where: { id, status: { in: [ImageStatus.PENDING, ImageStatus.PROCESSING] } },
    data: { status: ImageStatus.PROCESSING },
  });
  if (claimed.count === 0) return; // deleted or already final
  const image = await prisma.image.findUniqueOrThrow({ where: { id } });

  try {
    let decodable = await storage.get(image.storageKey);
    if (image.mimeType === 'image/heic') decodable = await heicToJpeg(decodable);

    const meta = await sharp(decodable, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;

    const preview = await sharp(decodable, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // honour EXIF orientation
      .resize(PREVIEW_MAX, PREVIEW_MAX, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
    const previewKey = previewKeyFor(id);
    await storage.put(previewKey, preview);

    const analysis = await analyzeImage(preview, { sizeBytes: image.sizeBytes, width, height });

    // Similarity + final status are decided under a per-session advisory lock so two
    // near-identical photos processed concurrently can't both be accepted.
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${image.sessionId}))`;
      const similar = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM images
        WHERE session_id = ${image.sessionId}
          AND status = 'ACCEPTED'
          AND id <> ${id}::uuid
          AND phash IS NOT NULL
          AND bit_count(('x' || phash)::bit(64) # ('x' || ${analysis.phash})::bit(64)) <= ${env.SIMILARITY_MAX_DISTANCE}
        LIMIT 1`;
      const reasons = [...analysis.reasons];
      if (similar.length > 0) reasons.push(RejectionReason.TOO_SIMILAR);

      await tx.image.update({
        where: { id },
        data: {
          width,
          height,
          previewKey,
          phash: analysis.phash,
          blurScore: analysis.blurScore,
          faceCount: analysis.faceCount,
          faceRatio: analysis.faceRatio,
          rejectionReasons: reasons,
          status: reasons.length ? ImageStatus.REJECTED : ImageStatus.ACCEPTED,
        },
      });
    });
    logger.info({ id, reasons: analysis.reasons }, 'image processed');
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') return; // deleted mid-flight
    logger.error({ err, id }, 'image processing failed');
    await prisma.image
      .update({
        where: { id },
        data: { status: ImageStatus.REJECTED, rejectionReasons: [RejectionReason.PROCESSING_FAILED] },
      })
      .catch(() => undefined);
  }
}

export const imageQueue = new JobQueue(processImage, env.PROCESSING_CONCURRENCY);

/** Re-enqueue work interrupted by a restart. */
export async function recoverPendingJobs(): Promise<number> {
  const rows = await prisma.image.findMany({
    where: { status: { in: [ImageStatus.PENDING, ImageStatus.PROCESSING] } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
  rows.forEach((r) => imageQueue.enqueue(r.id));
  return rows.length;
}
