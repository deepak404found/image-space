import { env } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { recoverPendingJobs } from './processing/pipeline.js';
import { warmupFaceModel } from './validators/face.js';

async function main() {
  await prisma.$connect();
  await warmupFaceModel();
  const server = createApp().listen(env.PORT, () => logger.info(`API listening on :${env.PORT}`));
  const recovered = await recoverPendingJobs();
  if (recovered) logger.info({ recovered }, 're-enqueued unfinished jobs');

  const shutdown = () => {
    server.close(() => prisma.$disconnect().finally(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  logger.error({ err }, 'failed to start');
  process.exit(1);
});
