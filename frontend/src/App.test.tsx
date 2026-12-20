import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 })));
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('rejects unsupported files on the client without uploading them', async () => {
    render(<App />);
    const input = screen.getByTestId('file-input');
    fireEvent.change(input, { target: { files: [new File(['x'], 'anim.gif', { type: 'image/gif' })] } });

    expect(await screen.findByText("Some Photos Didn't Meet Our Guidelines")).toBeInTheDocument();
    expect(screen.getByText('Unsupported format')).toBeInTheDocument();
    await waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.every(([, init]) => (init as RequestInit | undefined)?.method !== 'POST')).toBe(true),
    );
  });
});
