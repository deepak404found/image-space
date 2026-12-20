import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

const tmpDir = path.resolve(env.UPLOAD_DIR, 'tmp');
mkdirSync(tmpDir, { recursive: true });

/**
 * Stream uploads to disk under random names (never the client filename) so
 * large files don't sit in memory. Real type checking happens on the bytes later.
 */
export const uploadImages = multer({
  storage: multer.diskStorage({
    destination: tmpDir,
    filename: (_req, _file, cb) => cb(null, randomUUID()),
  }),
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: env.MAX_FILES_PER_REQUEST,
    fields: 10,
  },
}).array('images', env.MAX_FILES_PER_REQUEST);
