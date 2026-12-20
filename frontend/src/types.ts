export type ServerStatus = 'PENDING' | 'PROCESSING' | 'ACCEPTED' | 'REJECTED';

export interface ServerImage {
  id: string;
  originalName: string;
  status: ServerStatus;
  rejectionReasons: string[];
  width: number | null;
  height: number | null;
  sizeBytes: number;
  previewUrl: string | null;
  createdAt: string;
}

/** Client-side lifecycle: local states first, then mirrored server states. */
export type ItemStatus = 'UPLOADING' | 'UPLOAD_FAILED' | ServerStatus;

export interface UploadItem {
  key: string; // stable React key (local id, then server id)
  serverId?: string;
  name: string;
  status: ItemStatus;
  reasons: string[];
  localPreview?: string; // object URL, only for browser-renderable formats
  serverPreview?: string;
}
