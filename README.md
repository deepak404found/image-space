# Image Space — Photo Upload & Validation

Upload photos (JPG, PNG, HEIC); each one is validated asynchronously on the server and lands in **Accepted** or **Rejected** with a clear reason.

| Rule | How it's checked |
|---|---|
| Wrong format | Client: extension + MIME. Server: **magic bytes** (`file-type`) — extensions are never trusted |
| Too small | File < 20 KB or shortest side < 512 px |
| Too similar | 64-bit **dHash**, Hamming distance ≤ 10 vs. the session's accepted photos (computed in Postgres with `bit_count`) |
| Blurry | **Variance of the Laplacian**, measured on the face region (whole frame if no single face) |
| Face too small | SSD-MobileNet face detection (`@vladmandic/face-api` + `tfjs-node`); largest face < 5 % of the frame |
| Multiple faces | Same detector, > 1 face |
| (extra) No face | 0 faces detected |

HEIC is converted to JPEG (`heic-convert`) and every image gets a normalised, EXIF-rotated JPEG preview (`sharp`) because browsers can't render HEIC.

## Stack
- **Frontend:** React 19 + Vite + TypeScript, state in a reducer hook (`useImageUploads`), plain CSS.
- **Backend:** Node 20, Express 5, TypeScript, Prisma ORM, PostgreSQL, multer, sharp, zod, helmet, pino.
- **Storage:** local disk under `UPLOAD_DIR`, behind a `StorageProvider` interface (S3 / Supabase Storage drop-in).
- **Tests:** Vitest + Supertest (backend), Vitest + Testing Library (frontend).

## Architecture
```
React ──POST /images (multipart)──▶ Express ──▶ multer (disk temp, size/count limits)
  ▲                                   │  magic-byte check → move to storage → row PENDING
  │                                   │  respond 202 immediately
  │ poll GET /images (1.5s,           ▼
  │ only while pending)          JobQueue (in-process, bounded concurrency)
  │                                   │  HEIC→JPEG, preview, size/face/blur/hash
  └──────── status + reasons ◀── Postgres (advisory lock per session → similarity → ACCEPTED/REJECTED)
```

## API (`/api/v1`, all except `/file` need `X-Session-Id`)
| Method | Path | Description |
|---|---|---|
| POST | `/images` | multipart `images[]` (≤10 files, ≤120 MB each) → `202` with `PENDING` records |
| GET | `/images?status=&cursor=&limit=` | cursor-paginated list for the session |
| GET | `/images/:id` | single image status + reasons |
| GET | `/images/:id/file` | normalised JPEG preview |
| DELETE | `/images/:id` | delete record + files |
| GET | `/health` | health check |

Errors are always `{ "error": { "code", "message" } }`.

## Running locally
```bash
docker compose up -d                 # Postgres on :5433
cd backend && cp .env.example .env && npm i && npx prisma migrate dev && npm run dev   # :4000
cd frontend && cp .env.example .env && npm i && npm run dev                            # :5173
```
Tests: `npm test` in `backend/` (needs the DB running) and `frontend/`.

## Key decisions & trade-offs
- **Async processing via in-process queue.** Upload returns instantly; state lives in Postgres so jobs are re-enqueued on restart. For multiple instances, swap for BullMQ/SQS — the queue only carries image ids.
- **Polling over WebSockets.** One list request every 1.5 s and only while something is pending; simple and works behind any host.
- **Similarity in SQL.** Hashes are compared inside Postgres under a per-session advisory lock, so two near-duplicates uploaded together can't both be accepted.
- **Anonymous sessions.** No auth was in scope; a browser-generated id scopes listing and duplicate detection. Preview files are served by unguessable UUID (an `<img>` can't send headers).
- **Local disk storage.** Free and simple; production would use S3/Supabase Storage via the same interface (Render's disk is ephemeral).

## Security
Magic-byte type checks, multer size/count limits, sharp pixel limit (decompression bombs), random UUID storage keys + path-traversal guard, sanitised filenames, rejected files never stored, helmet + `nosniff`, CORS allowlist, rate limiting, zod-validated params, no stack traces in responses.
