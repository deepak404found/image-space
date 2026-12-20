import { describe, expect, it } from 'vitest';
import { JobQueue } from '../src/processing/queue.js';

describe('JobQueue', () => {
  it('respects concurrency and de-duplicates ids', async () => {
    let running = 0;
    let peak = 0;
    const seen: string[] = [];
    const q = new JobQueue(async (id) => {
      running++;
      peak = Math.max(peak, running);
      seen.push(id);
      await new Promise((r) => setTimeout(r, 20));
      running--;
    }, 2);
    ['a', 'b', 'b', 'c', 'd'].forEach((id) => q.enqueue(id));
    await q.onIdle();
    expect(peak).toBe(2);
    expect(seen.sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps going after a failing job', async () => {
    const done: string[] = [];
    const q = new JobQueue(async (id) => {
      if (id === 'bad') throw new Error('boom');
      done.push(id);
    }, 1);
    ['bad', 'ok'].forEach((id) => q.enqueue(id));
    await q.onIdle();
    expect(done).toEqual(['ok']);
  });
});
