export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:4000';
export const MAX_FILE_SIZE_MB = 120;
export const TARGET_PHOTOS = 10;
export const MIN_PHOTOS = 6;
