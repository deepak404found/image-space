import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { StorageProvider } from './StorageProvider.js';

const SAFE_KEY = /^[a-zA-Z0-9-]+(\/[a-zA-Z0-9-]+)*\.[a-z0-9]+$/;

export class LocalStorage implements StorageProvider {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  /** Resolve a key to an absolute path, refusing anything that escapes the root. */
  private resolve(key: string): string {
    if (!SAFE_KEY.test(key)) throw new Error(`Invalid storage key: ${key}`);
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error('Path traversal detected');
    return full;
  }

  async put(key: string, data: Buffer): Promise<void> {
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
  }

  async putFile(key: string, sourcePath: string): Promise<void> {
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    try {
      await rename(sourcePath, full);
    } catch {
      await copyFile(sourcePath, full); // cross-device fallback
      await rm(sourcePath, { force: true });
    }
  }

  get(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  stream(key: string) {
    return createReadStream(this.resolve(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }
}
