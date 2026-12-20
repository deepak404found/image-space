import { MAX_FILE_SIZE_MB } from '../config';

const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'heic', 'heif'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];

export type ClientRejection = 'UNSUPPORTED_FORMAT' | 'FILE_TOO_LARGE' | 'EMPTY_FILE';

/**
 * Fast pre-upload check (UX only — the server re-validates the real bytes).
 * Some browsers report an empty MIME type for HEIC, so the extension is the
 * primary signal and the MIME type must not contradict it.
 */
export function validateFile(file: File): ClientRejection | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXT.includes(ext)) return 'UNSUPPORTED_FORMAT';
  if (file.type && !ALLOWED_MIME.includes(file.type)) return 'UNSUPPORTED_FORMAT';
  if (file.size === 0) return 'EMPTY_FILE';
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) return 'FILE_TOO_LARGE';
  return null;
}

/** Browsers can't render HEIC; those show a placeholder until the server preview is ready. */
export const canPreviewLocally = (file: File) => /\.(jpe?g|png)$/i.test(file.name);

export const ACCEPT_ATTR = '.jpg,.jpeg,.png,.heic,.heif,image/jpeg,image/png,image/heic,image/heif';
