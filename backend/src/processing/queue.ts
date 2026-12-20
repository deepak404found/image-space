import { logger } from '../lib/logger.js';

type Handler = (id: string) => Promise<void>;

/**
 * Minimal in-process job queue with bounded concurrency and de-duplication.
 * Jobs are image ids; state lives in Postgres, so a restart can re-enqueue
 * PENDING/PROCESSING rows. Swap for BullMQ/SQS when running multiple instances.
 */
export class JobQueue {
  private readonly waiting: string[] = [];
  private readonly known = new Set<string>();
  private active = 0;
  private idleResolvers: Array<() => void> = [];

  constructor(
    private readonly handler: Handler,
    private readonly concurrency: number,
  ) {}

  enqueue(id: string): void {
    if (this.known.has(id)) return;
    this.known.add(id);
    this.waiting.push(id);
    this.drain();
  }

  /** Resolves once all queued and running jobs have finished (used by tests). */
  onIdle(): Promise<void> {
    if (this.active === 0 && this.waiting.length === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleResolvers.push(resolve));
  }

  private drain(): void {
    while (this.active < this.concurrency && this.waiting.length > 0) {
      const id = this.waiting.shift()!;
      this.active++;
      this.handler(id)
        .catch((err) => logger.error({ err, id }, 'job failed'))
        .finally(() => {
          this.active--;
          this.known.delete(id);
          this.drain();
          if (this.active === 0 && this.waiting.length === 0) {
            this.idleResolvers.splice(0).forEach((r) => r());
          }
        });
    }
  }
}
