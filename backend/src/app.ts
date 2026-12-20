import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { corsOrigins } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error.js';
import { imagesRouter } from './routes/images.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: corsOrigins, allowedHeaders: ['Content-Type', 'X-Session-Id'] }));
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.method === 'GET' } }));
  app.use(express.json({ limit: '100kb' }));
  app.use(
    '/api',
    rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }),
  );

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/v1/images', imagesRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
