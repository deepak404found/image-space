import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import { ImageStatus, type Image } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { imageQueue } from '../processing/pipeline.js';
import { RejectionReason } from '../validators/types.js';
import { detectFormatFromFile, FORMAT_MIME } from '../validators/format.js';
import { storage } from './storage/index.js';

export interface ImageDto {
  id: string;
  originalName: string;
  status: ImageStatus;
  rejectionReasons: string[];
  width: number | null;
  height: number | null;
  sizeBytes: number;
  previewUrl: string | null;
  createdAt: string;
}

export const toDto = (img: Image): ImageDto => ({
  id: img.id,
  originalName: img.originalName,
  status: img.status,
  rejectionReasons: img.rejectionReasons,
  width: img.width,
  height: img.height,
  sizeBytes: img.sizeBytes,
  previewUrl: img.previewKey ? `/api/v1/images/${img.id}/file` : null,
  createdAt: img.createdAt.toISOString(),
});

/** Strip path components / control chars; the name is metadata only, never a path. */
const sanitizeName = (name: string) =>
  // eslint-disable-next-line no-control-regex
  (name.split(/[\\/]/).pop() ?? 'upload').replace(/[\u0000-\u001f]/g, '').slice(0, 255);

export async function createImages(sessionId: string, files: Express.Multer.File[]) {
  const created: Image[] = [];
  for (const file of files) {
    const id = randomUUID();
    const format = await detectFormatFromFile(file.path);

    if (!format) {
      // Spoofed/unsupported file: keep a record for feedback, but never store the bytes.
      await rm(file.path, { force: true });
      created.push(
        await prisma.image.create({
          data: {
            id,
            sessionId,
            originalName: sanitizeName(file.originalname),
            mimeType: 'application/octet-stream',
            sizeBytes: file.size,
            storageKey: '',
            status: ImageStatus.REJECTED,
            rejectionReasons: [RejectionReason.INVALID_FORMAT],
          },
        }),
      );
      continue;
    }

    const storageKey = `originals/${id}.${format === 'jpeg' ? 'jpg' : format}`;
    await storage.putFile(storageKey, file.path);
    created.push(
      await prisma.image.create({
        data: {
          id,
          sessionId,
          originalName: sanitizeName(file.originalname),
          mimeType: FORMAT_MIME[format],
          sizeBytes: file.size,
          storageKey,
        },
      }),
    );
  }

  created.filter((img) => img.status === ImageStatus.PENDING).forEach((img) => imageQueue.enqueue(img.id));
  return created.map(toDto);
}

export async function listImages(
  sessionId: string,
  opts: { status?: ImageStatus; cursor?: string; limit: number },
) {
  const rows = await prisma.image.findMany({
    where: { sessionId, ...(opts.status && { status: opts.status }) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: opts.limit + 1,
    ...(opts.cursor && { cursor: { id: opts.cursor }, skip: 1 }),
  });
  const hasMore = rows.length > opts.limit;
  const items = rows.slice(0, opts.limit);
  return { items: items.map(toDto), nextCursor: hasMore ? items[items.length - 1].id : null };
}

export const getImage = (sessionId: string, id: string) =>
  prisma.image.findFirst({ where: { id, sessionId } });

export const getImageById = (id: string) => prisma.image.findUnique({ where: { id } });

export async function deleteImage(sessionId: string, id: string): Promise<boolean> {
  const img = await getImage(sessionId, id);
  if (!img) return false;
  await prisma.image.delete({ where: { id } });
  await Promise.all(
    [img.storageKey, img.previewKey].filter((k): k is string => !!k).map((k) => storage.delete(k)),
  );
  return true;
}
