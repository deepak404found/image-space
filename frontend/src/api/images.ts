import { API_URL } from '../config';
import type { ServerImage } from '../types';

const SESSION_KEY = 'image-space-session';

/** Anonymous per-browser session id; scopes the user's uploads on the server. */
export function getSessionId(): string {
  let sid = localStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: { 'X-Session-Id': getSessionId(), ...init.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const absoluteUrl = (path: string) => `${API_URL}${path}`;

export async function uploadImages(files: File[]): Promise<ServerImage[]> {
  const form = new FormData();
  files.forEach((f) => form.append('images', f));
  const { data } = await request<{ data: ServerImage[] }>('/images', { method: 'POST', body: form });
  return data;
}

export async function listImages(): Promise<ServerImage[]> {
  const { data } = await request<{ data: ServerImage[] }>('/images?limit=100');
  return data;
}

export const deleteImage = (id: string) => request<void>(`/images/${id}`, { method: 'DELETE' });
