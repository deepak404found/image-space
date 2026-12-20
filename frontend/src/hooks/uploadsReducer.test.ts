import { describe, expect, it } from 'vitest';
import type { ServerImage, UploadItem } from '../types';
import { isInFlight, uploadsReducer } from './uploadsReducer';

const server = (id: string, over: Partial<ServerImage> = {}): ServerImage => ({
  id,
  originalName: `${id}.jpg`,
  status: 'PENDING',
  rejectionReasons: [],
  width: null,
  height: null,
  sizeBytes: 1,
  previewUrl: null,
  createdAt: new Date().toISOString(),
  ...over,
});

const local = (key: string): UploadItem => ({ key, name: `${key}.jpg`, status: 'UPLOADING', reasons: [] });

describe('uploadsReducer', () => {
  it('links local items to server records in upload order, then syncs status', () => {
    let state = uploadsReducer([], { type: 'add', items: [local('a'), local('b')] });
    state = uploadsReducer(state, { type: 'uploaded', keys: ['a', 'b'], images: [server('s1'), server('s2')] });
    expect(state.map((i) => i.serverId)).toEqual(['s1', 's2']);
    expect(state.every(isInFlight)).toBe(true);

    state = uploadsReducer(state, {
      type: 'sync',
      images: [
        server('s1', { status: 'ACCEPTED', previewUrl: '/p1' }),
        server('s2', { status: 'REJECTED', rejectionReasons: ['BLURRY'] }),
      ],
    });
    expect(state[0]).toMatchObject({ status: 'ACCEPTED', serverPreview: '/p1', key: 'a' });
    expect(state[1]).toMatchObject({ status: 'REJECTED', reasons: ['BLURRY'] });
    expect(state.some(isInFlight)).toBe(false);
  });

  it('marks failed uploads with a reason', () => {
    const state = uploadsReducer([local('a')], { type: 'uploadFailed', keys: ['a'] });
    expect(state[0]).toMatchObject({ status: 'UPLOAD_FAILED', reasons: ['UPLOAD_FAILED'] });
  });

  it('hydration merges without duplicating known server ids', () => {
    let state = uploadsReducer([], { type: 'hydrate', images: [server('s1')] });
    state = uploadsReducer(state, { type: 'hydrate', images: [server('s1'), server('s2')] });
    expect(state.map((i) => i.serverId)).toEqual(['s1', 's2']);
  });

  it('removes by key', () => {
    expect(uploadsReducer([local('a'), local('b')], { type: 'remove', key: 'a' }).map((i) => i.key)).toEqual(['b']);
  });
});
