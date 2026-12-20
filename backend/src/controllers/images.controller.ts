import type { Request, Response } from 'express';
import { ImageStatus } from '@prisma/client';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { storage } from '../services/storage/index.js';
import * as images from '../services/image.service.js';

const idParam = z.object({ id: z.string().uuid() });
const listQuery = z.object({
  status: z.nativeEnum(ImageStatus).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const notFound = () => new AppError(404, 'IMAGE_NOT_FOUND', 'Image not found');

export async function upload(req: Request, res: Response) {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw new AppError(400, 'NO_FILES', 'No files uploaded (field "images")');
  const data = await images.createImages(req.sessionId, files);
  res.status(202).json({ data });
}

export async function list(req: Request, res: Response) {
  const result = await images.listImages(req.sessionId, listQuery.parse(req.query));
  res.json({ data: result.items, nextCursor: result.nextCursor });
}

export async function getOne(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const img = await images.getImage(req.sessionId, id);
  if (!img) throw notFound();
  res.json({ data: images.toDto(img) });
}

export async function remove(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  if (!(await images.deleteImage(req.sessionId, id))) throw notFound();
  res.status(204).end();
}

/**
 * Serves the normalised JPEG preview. Accessed by unguessable UUID (capability URL)
 * because <img> tags can't send the session header.
 */
export async function file(req: Request, res: Response) {
  const { id } = idParam.parse(req.params);
  const img = await images.getImageById(id);
  if (!img?.previewKey) throw notFound();
  res.set({
    'Content-Type': 'image/jpeg',
    'Cache-Control': 'private, max-age=86400, immutable',
    'Content-Disposition': 'inline',
  });
  storage
    .stream(img.previewKey)
    .on('error', () => res.destroy())
    .pipe(res);
}
