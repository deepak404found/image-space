import { env } from '../../config/env.js';
import { LocalStorage } from './LocalStorage.js';
import type { StorageProvider } from './StorageProvider.js';

export const storage: StorageProvider = new LocalStorage(env.UPLOAD_DIR);
export type { StorageProvider };
