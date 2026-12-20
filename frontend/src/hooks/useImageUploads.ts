import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import * as api from '../api/images';
import type { UploadItem } from '../types';
import { canPreviewLocally, validateFile } from '../utils/validateFile';
import { isInFlight, uploadsReducer } from './uploadsReducer';

const POLL_MS = 1500;

export function useImageUploads() {
  const [items, dispatch] = useReducer(uploadsReducer, []);
  const objectUrls = useRef(new Set<string>());

  // Restore this browser session's uploads.
  useEffect(() => {
    api.listImages().then((images) => dispatch({ type: 'hydrate', images })).catch(() => undefined);
  }, []);

  // Poll only while something is still being uploaded/processed.
  const hasPending = items.some((i) => i.serverId && isInFlight(i));
  useEffect(() => {
    if (!hasPending) return;
    const timer = setInterval(() => {
      api.listImages().then((images) => dispatch({ type: 'sync', images })).catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [hasPending]);

  // Release object URLs on unmount.
  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    const toUpload: { key: string; file: File }[] = [];
    const newItems: UploadItem[] = files.map((file) => {
      const key = crypto.randomUUID();
      const rejection = validateFile(file);
      let localPreview: string | undefined;
      if (!rejection && canPreviewLocally(file)) {
        localPreview = URL.createObjectURL(file);
        objectUrls.current.add(localPreview);
      }
      if (!rejection) toUpload.push({ key, file });
      return {
        key,
        name: file.name,
        status: rejection ? 'REJECTED' : 'UPLOADING',
        reasons: rejection ? [rejection] : [],
        localPreview,
      };
    });
    dispatch({ type: 'add', items: newItems });
    if (toUpload.length === 0) return;

    const keys = toUpload.map((u) => u.key);
    try {
      const images = await api.uploadImages(toUpload.map((u) => u.file));
      dispatch({ type: 'uploaded', keys, images });
    } catch {
      dispatch({ type: 'uploadFailed', keys });
    }
  }, []);

  const removeItem = useCallback(async (item: UploadItem) => {
    if (item.serverId) {
      try {
        await api.deleteImage(item.serverId);
      } catch {
        return; // keep it visible if the server delete failed
      }
    }
    if (item.localPreview) {
      URL.revokeObjectURL(item.localPreview);
      objectUrls.current.delete(item.localPreview);
    }
    dispatch({ type: 'remove', key: item.key });
  }, []);

  const groups = useMemo(
    () => ({
      inFlight: items.filter(isInFlight),
      accepted: items.filter((i) => i.status === 'ACCEPTED'),
      rejected: items.filter((i) => i.status === 'REJECTED' || i.status === 'UPLOAD_FAILED'),
    }),
    [items],
  );

  return { items, ...groups, isUploading: items.some((i) => i.status === 'UPLOADING'), addFiles, removeItem };
}
