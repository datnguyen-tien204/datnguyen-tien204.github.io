import { BASE, USE_MOCK_DATA, mockResolve, req, upload } from '../core/http';

const MOCK_AUTH_USER = {
  user_id: 'mock-user-001',
  email: 'test@example.com',
  full_name: 'Test User',
  is_admin: true,
};

export const authRegister = (b, opts = {}) => {
  if (USE_MOCK_DATA) {
    return mockResolve({
      access_token: 'mock-token',
      user: { ...MOCK_AUTH_USER, email: b?.email || MOCK_AUTH_USER.email, full_name: b?.full_name || MOCK_AUTH_USER.full_name },
    });
  }
  return req('/auth/register', { method: 'POST', body: JSON.stringify(b), timeoutMs: 60000, ...opts });
};

export const authLogin = (b, opts = {}) => {
  if (USE_MOCK_DATA) {
    if (!b?.email || !b?.password) throw new Error('Email/password is required');
    return mockResolve({
      access_token: 'mock-token',
      user: { ...MOCK_AUTH_USER, email: b.email },
    });
  }
  return req('/auth/login', { method: 'POST', body: JSON.stringify(b), timeoutMs: 60000, ...opts });
};

export const authSendEmailCode = (email, purpose = 'register', opts = {}) => {
  if (USE_MOCK_DATA) return mockResolve({ ok: true, expires_minutes: 10 });
  return req('/auth/email/code', {
    method: 'POST',
    body: JSON.stringify({ email, purpose }),
    timeoutMs: 30000,
    ...opts,
  });
};

export const authResetPassword = (b, opts = {}) => {
  if (USE_MOCK_DATA) return mockResolve({ ok: true });
  return req('/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify(b),
    timeoutMs: 30000,
    ...opts,
  });
};

export const authOAuthStartUrl = (provider, next = '/dashboard') => {
  const params = new URLSearchParams({ next });
  return `${BASE}/auth/oauth/${provider}/start?${params.toString()}`;
};

export const authMe = () => {
  if (USE_MOCK_DATA) return mockResolve(MOCK_AUTH_USER);
  return req('/auth/me');
};

export const authUpdateMe = (b) => req('/auth/me', { method: 'PUT', body: JSON.stringify(b) });
export const authEvaluateCV = () => req('/auth/me/cv/evaluate', { method: 'POST' });
export const authUploadCV = (f) => {
  const fd = new FormData();
  fd.append('file', f);
  return upload('/auth/me/cv', fd);
};
