import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearToken, getToken, req, setToken, upload } from '../../../services/core/http';

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

describe('core http functional and edge behavior', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    vi.mocked(fetch).mockReset();
    window.history.pushState({}, '', '/dashboard');
  });

  it.each([
    ['token-a'],
    [''],
    ['Bearer-looking-token'],
  ])('stores and clears auth token: %s', (token) => {
    setToken(token);
    expect(getToken()).toBe(token);

    clearToken();
    expect(getToken()).toBe('');
  });

  it.each([
    ['/health', { ok: true }],
    ['/report/session-1', { report_id: 'r1' }],
    ['/learning-paths', [{ id: 'p1' }]],
  ])('sends JSON request and parses response for %s', async (path, payload) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(payload));

    await expect(req(path)).resolves.toEqual(payload);

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(path),
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    );
  });

  it('attaches bearer token when available', async () => {
    setToken('abc123');
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ok: true }));

    await req('/secure');

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer abc123' }),
      }),
    );
  });

  it.each([
    [400, { detail: 'Bad data' }, 'Bad data'],
    [403, { detail: 'Forbidden' }, 'Forbidden'],
    [500, {}, 'API Error'],
  ])('throws useful API errors for status %s', async (status, body, expected) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(body, { status, statusText: 'Internal Server Error' }));

    await expect(req('/bad')).rejects.toThrow(expected);
  });

  it('clears token and emits unauthorized event on 401', async () => {
    const listener = vi.fn();
    window.addEventListener('auth:unauthorized', listener);
    setToken('expired');
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ detail: 'expired' }, { status: 401 }));

    await expect(req('/secure')).rejects.toThrow('Phiên đăng nhập đã hết hạn');

    expect(getToken()).toBe('');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: { path: '/dashboard' } }));
  });

  it('does not dispatch unauthorized event when already on auth page', async () => {
    const listener = vi.fn();
    window.history.pushState({}, '', '/auth');
    window.addEventListener('auth:unauthorized', listener);
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({}, { status: 401 }));

    await expect(req('/secure')).rejects.toThrow('Phiên đăng nhập đã hết hạn');

    expect(listener).not.toHaveBeenCalled();
  });

  it('returns null for 204 responses', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(req('/empty')).resolves.toBeNull();
  });

  it('maps network TypeError into backend connectivity message', async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('failed'));

    await expect(req('/offline')).rejects.toThrow('Khong ket noi duoc toi backend');
  });

  it('maps AbortError into timeout message', async () => {
    vi.mocked(fetch).mockImplementationOnce((_url, options: any) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));

    const promise = req('/slow', { timeoutMs: 10 });
    const assertion = expect(promise).rejects.toThrow('Yeu cau qua lau');
    await vi.advanceTimersByTimeAsync(11);

    await assertion;
  });

  it('upload sends form data without JSON content type', async () => {
    const formData = new FormData();
    formData.append('file', new Blob(['hello']), 'hello.txt');
    setToken('upload-token');
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ uploaded: true }));

    await expect(upload('/files', formData)).resolves.toEqual({ uploaded: true });

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/files'),
      expect.objectContaining({
        method: 'POST',
        body: formData,
        headers: { Authorization: 'Bearer upload-token' },
      }),
    );
  });

  it.each([
    [400, { detail: 'File too large' }, 'File too large'],
    [500, {}, 'Upload Error'],
  ])('upload throws useful errors for status %s', async (status, body, expected) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(body, { status, statusText: 'Internal Server Error' }));

    await expect(upload('/files', new FormData())).rejects.toThrow(expected);
  });
});
