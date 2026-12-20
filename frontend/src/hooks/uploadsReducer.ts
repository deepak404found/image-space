import type { ServerImage, UploadItem } from '../types';

export type Action =
  | { type: 'hydrate'; images: ServerImage[] }
  | { type: 'add'; items: UploadItem[] }
  | { type: 'uploaded'; keys: string[]; images: ServerImage[] }
  | { type: 'uploadFailed'; keys: string[] }
  | { type: 'sync'; images: ServerImage[] }
  | { type: 'remove'; key: string };

export const fromServer = (img: ServerImage): UploadItem => ({
  key: img.id,
  serverId: img.id,
  name: img.originalName,
  status: img.status,
  reasons: img.rejectionReasons,
  serverPreview: img.previewUrl ?? undefined,
});

const merge = (item: UploadItem, img: ServerImage): UploadItem => ({
  ...item,
  status: img.status,
  reasons: img.rejectionReasons,
  serverPreview: img.previewUrl ?? item.serverPreview,
});

export function uploadsReducer(state: UploadItem[], action: Action): UploadItem[] {
  switch (action.type) {
    case 'hydrate': {
      // Merge rather than replace, in case the user added files before hydration resolved.
      const known = new Set(state.map((i) => i.serverId).filter(Boolean));
      return [...state, ...action.images.filter((img) => !known.has(img.id)).map(fromServer)];
    }
    case 'add':
      return [...action.items, ...state];
    case 'uploaded': {
      // Server returns records in the same order the files were sent.
      const byKey = new Map(action.keys.map((k, i) => [k, action.images[i]]));
      return state.map((item) => {
        const img = byKey.get(item.key);
        return img ? { ...merge(item, img), serverId: img.id } : item;
      });
    }
    case 'uploadFailed':
      return state.map((item) =>
        action.keys.includes(item.key) ? { ...item, status: 'UPLOAD_FAILED', reasons: ['UPLOAD_FAILED'] } : item,
      );
    case 'sync': {
      const byId = new Map(action.images.map((img) => [img.id, img]));
      return state.map((item) => {
        const img = item.serverId ? byId.get(item.serverId) : undefined;
        return img ? merge(item, img) : item;
      });
    }
    case 'remove':
      return state.filter((item) => item.key !== action.key);
  }
}

export const isInFlight = (item: UploadItem) =>
  item.status === 'UPLOADING' || item.status === 'PENDING' || item.status === 'PROCESSING';
