import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addBookmark,
  createCourse,
  createCourseReview,
  createShare,
  getCourseReviews,
  getCourses,
  redeemShare,
  removeBookmark,
  upgradeSubscription,
} from '../../../services/api';
import { clearToken, getToken, req, setToken, upload } from '../../../services/core/http';

const jsonResponse = (body: unknown, init: Partial<Response> = {}) => ({
  ok: init.ok ?? true,
  status: init.status ?? 200,
  statusText: init.statusText ?? 'OK',
  json: vi.fn(() => Promise.resolve(body)),
});

describe('HTTP core — token and request behavior', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(window.fetch).mockReset();
  });

  it('stores and reads auth token', () => {
    setToken('token-123');

    expect(getToken()).toBe('token-123');
  });

  it('clears auth token', () => {
    setToken('token-123');
    clearToken();

    expect(getToken()).toBe('');
  });

  it('sends JSON content type by default', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ ok: true }) as Response);

    await req('/health');

    expect(vi.mocked(window.fetch).mock.calls[0][1]?.headers).toMatchObject({
      'Content-Type': 'application/json',
    });
  });

  it('adds bearer token when token exists', async () => {
    setToken('token-123');
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ ok: true }) as Response);

    await req('/me');

    expect(vi.mocked(window.fetch).mock.calls[0][1]?.headers).toMatchObject({
      Authorization: 'Bearer token-123',
    });
  });

  it('allows caller headers to override defaults', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ ok: true }) as Response);

    await req('/custom', { headers: { 'X-Test': 'yes', 'Content-Type': 'application/problem+json' } });

    expect(vi.mocked(window.fetch).mock.calls[0][1]?.headers).toMatchObject({
      'X-Test': 'yes',
      'Content-Type': 'application/problem+json',
    });
  });

  it('returns parsed JSON for successful response', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ value: 42 }) as Response);

    await expect(req('/value')).resolves.toEqual({ value: 42 });
  });

  it('returns null for 204 response', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({}, { status: 204 }) as Response);

    await expect(req('/empty')).resolves.toBeNull();
  });

  it('clears token and dispatches unauthorized event on 401', async () => {
    const listener = vi.fn();
    window.addEventListener('auth:unauthorized', listener);
    setToken('expired');
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ detail: 'Unauthorized' }, { ok: false, status: 401 }) as Response);

    await expect(req('/private')).rejects.toThrow('Phiên đăng nhập');

    expect(getToken()).toBe('');
    expect(listener).toHaveBeenCalled();
    window.removeEventListener('auth:unauthorized', listener);
  });

  it('uses API error detail from JSON body', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ detail: 'Bad request' }, { ok: false, status: 400 }) as Response);

    await expect(req('/bad')).rejects.toThrow('Bad request');
  });

  it('falls back to status text when error JSON fails', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: 'Server Error',
      json: vi.fn(() => Promise.reject(new Error('not json'))),
    } as unknown as Response);

    await expect(req('/bad-json')).rejects.toThrow('Server Error');
  });

  it('maps network TypeError to user-facing message', async () => {
    vi.mocked(window.fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(req('/offline')).rejects.toThrow('Khong ket noi');
  });

  it('upload posts FormData without JSON content type', async () => {
    setToken('token-123');
    const form = new FormData();
    form.append('file', new Blob(['x']), 'a.txt');
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ uploaded: true }) as Response);

    await upload('/upload', form);

    expect(vi.mocked(window.fetch).mock.calls[0][1]?.headers).toEqual({
      Authorization: 'Bearer token-123',
    });
  });

  it('upload throws detail for failed response', async () => {
    vi.mocked(window.fetch).mockResolvedValueOnce(jsonResponse({ detail: 'Upload failed' }, { ok: false, status: 400 }) as Response);

    await expect(upload('/upload', new FormData())).rejects.toThrow('Upload failed');
  });
});

describe('API service contracts — URL, query and body encoding', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(window.fetch).mockReset();
    vi.mocked(window.fetch).mockResolvedValue(jsonResponse({ ok: true }) as Response);
  });

  it('getCourses serializes query params', async () => {
    await getCourses({ category: 'technical', q: 'react hooks' });

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/courses?category=technical&q=react+hooks');
  });

  it('getCourseReviews serializes pagination params', async () => {
    await getCourseReviews('course-1', { page: 2, sort: 'recent' });

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/courses/course-1/reviews?page=2&sort=recent');
  });

  it('createCourse sends POST JSON body', async () => {
    await createCourse({ title: 'Course', price: 0 });

    const options = vi.mocked(window.fetch).mock.calls[0][1];
    expect(options?.method).toBe('POST');
    expect(JSON.parse(String(options?.body))).toEqual({ title: 'Course', price: 0 });
  });

  it('createCourseReview sends course-scoped review body', async () => {
    await createCourseReview('course-1', { rating: 5, review_text: 'Good' });

    const [url, options] = vi.mocked(window.fetch).mock.calls[0];
    expect(String(url)).toContain('/courses/course-1/reviews');
    expect(JSON.parse(String(options?.body))).toEqual({ rating: 5, review_text: 'Good' });
  });

  it('addBookmark sends target and bookmark metadata', async () => {
    await addBookmark('lesson-1', 'lesson', 'Title', 'Notes');

    const options = vi.mocked(window.fetch).mock.calls[0][1];
    expect(JSON.parse(String(options?.body))).toEqual({
      target_id: 'lesson-1',
      bookmark_type: 'lesson',
      title: 'Title',
      notes: 'Notes',
    });
  });

  it('removeBookmark uses DELETE', async () => {
    await removeBookmark('bookmark-1');

    expect(vi.mocked(window.fetch).mock.calls[0][1]?.method).toBe('DELETE');
  });

  it('upgradeSubscription sends billing cycle payload', async () => {
    await upgradeSubscription('premium', 'yearly');

    expect(JSON.parse(String(vi.mocked(window.fetch).mock.calls[0][1]?.body))).toEqual({
      tier: 'premium',
      billing_cycle: 'yearly',
    });
  });

  it('createShare defaults max uses to zero', async () => {
    await createShare('path-1');

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/subscriptions/shares?path_id=path-1&max_uses=0');
    expect(vi.mocked(window.fetch).mock.calls[0][1]?.method).toBe('POST');
  });

  it('createShare preserves custom max uses', async () => {
    await createShare('path-1', 5);

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/subscriptions/shares?path_id=path-1&max_uses=5');
    expect(vi.mocked(window.fetch).mock.calls[0][1]?.method).toBe('POST');
  });

  it('redeemShare preserves share code casing', async () => {
    await redeemShare('AbC123');

    expect(JSON.parse(String(vi.mocked(window.fetch).mock.calls[0][1]?.body))).toEqual({
      share_code: 'AbC123',
    });
  });

  it('getCourses supports empty params without crashing', async () => {
    await getCourses();

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/courses?');
  });

  it('getCourseReviews supports empty params without crashing', async () => {
    await getCourseReviews('course-1');

    expect(String(vi.mocked(window.fetch).mock.calls[0][0])).toContain('/courses/course-1/reviews?');
  });
});
