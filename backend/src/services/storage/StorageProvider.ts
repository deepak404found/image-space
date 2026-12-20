import type { Readable } from 'node:stream';

/**
 * Storage abstraction. LocalStorage is used for now; an S3/Supabase Storage
 * implementation can be swapped in without touching callers.
 */
export interface StorageProvider {
  put(key: string, data: Buffer): Promise<void>;
  /** Move a local temp file into storage (avoids buffering large uploads in memory). */
  putFile(key: string, sourcePath: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  stream(key: string): Readable;
  delete(key: string): Promise<void>;
}
