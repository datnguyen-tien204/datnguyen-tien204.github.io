const API_DEFAULT = '/api/v1';
const WS_DEFAULT = typeof window !== 'undefined'
  ? window.location.origin.replace(/^http/, 'ws')
  : 'ws://localhost:8000';

export const BASE = import.meta.env.VITE_API_URL || API_DEFAULT;
export const WS_BASE = import.meta.env.VITE_WS_URL || WS_DEFAULT;
export const USE_MOCK_DATA = String(import.meta.env.VITE_USE_MOCK_DATA || '').toLowerCase() === 'true';

export function getToken() {
  return typeof window !== 'undefined' ? (window.localStorage.getItem('iai_token') || '') : '';
}

export function setToken(t) {
  if (typeof window !== 'undefined') window.localStorage.setItem('iai_token', t);
}

export function clearToken() {
  if (typeof window !== 'undefined') window.localStorage.removeItem('iai_token');
}

export function withWsToken(url) {
  const token = getToken();
  if (!token) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}token=${encodeURIComponent(token)}`;
}

export async function req(path, opts = {}) {
  const token = getToken();

  const controller = new AbortController();
  const timeoutMs = opts.timeoutMs || 15000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };
  try {
    const res = await fetch(`${BASE}${path}`, { ...opts, headers, signal: controller.signal });

    if (res.status === 401) {
      clearToken();
      if (typeof window !== 'undefined' && window.location.pathname !== '/auth') {
        window.dispatchEvent(new CustomEvent('auth:unauthorized', { detail: { path: window.location.pathname } }));
      }
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    }
    if (!res.ok) {
      const e = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(e.detail || 'API Error');
    }
    if (res.status === 204) return null;
    return res.json();
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Yeu cau qua lau. Vui long thu lai.');
    }
    if (error instanceof TypeError) {
      throw new Error('Khong ket noi duoc toi backend. Vui long kiem tra server.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function upload(path, formData) {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(e.detail || 'Upload Error');
  }
  return res.json();
}

export const mockResolve = (data) => Promise.resolve(structuredClone(data));
export const mockId = () => `mock-${Date.now()}`;
