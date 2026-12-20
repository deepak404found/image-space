import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  UPLOAD_DIR: z.string().default('./uploads'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(120),
  MAX_FILES_PER_REQUEST: z.coerce.number().int().positive().default(10),
  PROCESSING_CONCURRENCY: z.coerce.number().int().positive().default(2),
  MIN_FILE_SIZE_KB: z.coerce.number().nonnegative().default(20),
  MIN_DIMENSION_PX: z.coerce.number().int().positive().default(512),
  BLUR_THRESHOLD: z.coerce.number().nonnegative().default(50),
  MIN_FACE_RATIO: z.coerce.number().min(0).max(1).default(0.05),
  FACE_MIN_CONFIDENCE: z.coerce.number().min(0).max(1).default(0.5),
  SIMILARITY_MAX_DISTANCE: z.coerce.number().int().min(0).max(64).default(10),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const corsOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
