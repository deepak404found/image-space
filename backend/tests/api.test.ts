import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { imageQueue } from '../src/processing/pipeline.js';
import { noiseJpeg, randomSession, solidJpeg } from './helpers.js';

const app = createApp();
const api = '/api/v1/images';
const sessions: string[] = [];

const session = () => {
  const s = randomSession();
  sessions.push(s);
  return s;
};

async function settled(sid: string) {
  await imageQueue.onIdle();
  const res = await request(app).get(api).set('X-Session-Id', sid);
  return res.body.data as Array<{ id: string; originalName: string; status: string; rejectionReasons: string[]; previewUrl: string | null }>;
}

beforeAll(() => prisma.$connect());
afterAll(async () => {
  await prisma.image.deleteMany({ where: { sessionId: { in: sessions } } });
  await prisma.$disconnect();
  await rm('./uploads-test', { recursive: true, force: true });
});

describe('Images API', () => {
  it('requires a session header', async () => {
    const res = await request(app).get(api);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_SESSION');
  });

  it('400s when no files are sent', async () => {
    const res = await request(app).post(api).set('X-Session-Id', session());
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_FILES');
  });

  it('accepts upload with 202 and processes asynchronously', async () => {
    const sid = session();
    const res = await request(app)
      .post(api)
      .set('X-Session-Id', sid)
      .attach('images', await noiseJpeg(900, 900), 'noise.jpg');
    expect(res.status).toBe(202);
    expect(res.body.data[0].status).toBe('PENDING');

    const [img] = await settled(sid);
    // Random noise has no face → rejected, but proves the full pipeline ran.
    expect(img.status).toBe('REJECTED');
    expect(img.rejectionReasons).toContain('NO_FACE');
    expect(img.previewUrl).toMatch(/\/file$/);

    const file = await request(app).get(img.previewUrl!);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/jpeg');
    expect(file.headers['x-content-type-options']).toBe('nosniff');
  });

  it('rejects a spoofed extension (text named .jpg) without storing bytes', async () => {
    const sid = session();
    const res = await request(app)
      .post(api)
      .set('X-Session-Id', sid)
      .attach('images', Buffer.from('<?php echo "hi"; ?>'), 'evil.jpg');
    expect(res.status).toBe(202);
    expect(res.body.data[0].status).toBe('REJECTED');
    expect(res.body.data[0].rejectionReasons).toEqual(['INVALID_FORMAT']);
    expect(res.body.data[0].previewUrl).toBeNull();
  });

  it('flags images too small in resolution', async () => {
    const sid = session();
    await request(app).post(api).set('X-Session-Id', sid).attach('images', await noiseJpeg(200, 200), 'tiny.jpg');
    const [img] = await settled(sid);
    expect(img.rejectionReasons).toContain('TOO_SMALL');
  });

  it('flags blurry images', async () => {
    const sid = session();
    await request(app).post(api).set('X-Session-Id', sid).attach('images', await solidJpeg(900, 900), 'flat.jpg');
    const [img] = await settled(sid);
    expect(img.rejectionReasons).toContain('BLURRY');
  });

  it('sanitises path components out of the original filename', async () => {
    const sid = session();
    const res = await request(app)
      .post(api)
      .set('X-Session-Id', sid)
      .attach('images', await noiseJpeg(600, 600), '../../etc/passwd.jpg');
    expect(res.body.data[0].originalName).toBe('passwd.jpg');
    await imageQueue.onIdle();
  });

  it('isolates sessions and paginates', async () => {
    const sid = session();
    const req = request(app).post(api).set('X-Session-Id', sid);
    for (let i = 0; i < 3; i++) req.attach('images', Buffer.from(`txt ${i}`), `f${i}.jpg`);
    await req;

    const page1 = await request(app).get(`${api}?limit=2`).set('X-Session-Id', sid);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.nextCursor).toBeTruthy();
    const page2 = await request(app).get(`${api}?limit=2&cursor=${page1.body.nextCursor}`).set('X-Session-Id', sid);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.nextCursor).toBeNull();

    const other = await request(app).get(api).set('X-Session-Id', session());
    expect(other.body.data).toHaveLength(0);
    const foreign = await request(app).get(`${api}/${page1.body.data[0].id}`).set('X-Session-Id', session());
    expect(foreign.status).toBe(404);
  });

  it('filters by status and validates query params', async () => {
    const sid = session();
    expect((await request(app).get(`${api}?status=NOPE`).set('X-Session-Id', sid)).status).toBe(400);
    expect((await request(app).get(`${api}/not-a-uuid`).set('X-Session-Id', sid)).status).toBe(400);
    const res = await request(app).get(`${api}?status=ACCEPTED`).set('X-Session-Id', sid);
    expect(res.status).toBe(200);
  });

  it('deletes an image and its files', async () => {
    const sid = session();
    await request(app).post(api).set('X-Session-Id', sid).attach('images', await noiseJpeg(600, 600), 'x.jpg');
    const [img] = await settled(sid);
    const row = await prisma.image.findUniqueOrThrow({ where: { id: img.id } });
    expect(existsSync(path.resolve('./uploads-test', row.storageKey))).toBe(true);

    expect((await request(app).delete(`${api}/${img.id}`).set('X-Session-Id', sid)).status).toBe(204);
    expect(existsSync(path.resolve('./uploads-test', row.storageKey))).toBe(false);
    expect((await request(app).get(`${api}/${img.id}`).set('X-Session-Id', sid)).status).toBe(404);
  });
});

// Face-based rules need real photos; these run when the local QA fixtures exist (not committed).
const FIX = path.resolve('../local/test-images/derived');
describe.skipIf(!existsSync(FIX))('face rules with real photos', () => {
  const upload = async (sid: string, ...names: string[]) => {
    const req = request(app).post(api).set('X-Session-Id', sid);
    for (const n of names) req.attach('images', await readFile(path.join(FIX, n)), n);
    await req;
    return settled(sid);
  };
  const byName = (rows: Awaited<ReturnType<typeof settled>>, n: string) => rows.find((r) => r.originalName === n)!;

  it('accepts a good single-face photo, rejects its near-duplicate', async () => {
    const sid = session();
    await upload(sid, 'single_large.jpg');
    const rows = await upload(sid, 'single_dup.jpg');
    expect(byName(rows, 'single_large.jpg').status).toBe('ACCEPTED');
    expect(byName(rows, 'single_dup.jpg').rejectionReasons).toContain('TOO_SIMILAR');
  });

  it('rejects multiple faces, far-away face, blurry face and no face', async () => {
    const sid = session();
    const rows = await upload(sid, 'group.jpg', 'face_far.jpg', 'single_blurry.jpg', 'no_face.jpg');
    expect(byName(rows, 'group.jpg').rejectionReasons).toContain('MULTIPLE_FACES');
    expect(byName(rows, 'face_far.jpg').rejectionReasons).toContain('FACE_TOO_SMALL');
    expect(byName(rows, 'single_blurry.jpg').rejectionReasons).toContain('BLURRY');
    expect(byName(rows, 'no_face.jpg').rejectionReasons).toContain('NO_FACE');
  });
});
