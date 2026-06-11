import { req, upload } from '../core/http';

export const getAdminUsers = () => req('/admin/users');

export const createSession = (b) => req('/sessions/', { method: 'POST', body: JSON.stringify(b) });
export const createQuickSession = (b) => req('/sessions/quick', { method: 'POST', body: JSON.stringify(b) });
export const getSession = (id) => req(`/sessions/${id}`);
export const deleteSession = (id) => req(`/sessions/${id}`, { method: 'DELETE' });

export const getInterviewStatus = (id) => req(`/interview/${id}/status`);
export const endSession = (id) => req(`/interview/${id}/end`, { method: 'POST' });

export const getCVSummary = (id) => req(`/cv/${id}/summary`);
export const getReport = (id) => req(`/report/${id}`);
export const createReport = (id) => req(`/report/${id}`, { method: 'POST' });
export const getPracticeReport = (id, opts = {}) => req(`/practice/report/${id}`, opts);
export const savePracticeReport = (id) => req(`/practice/report/${id}/save`, { method: 'POST' });

export const getProgressSummary = (limit = 50, role) => {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (role) params.set('role', role);
  return req(`/progress/summary?${params.toString()}`);
};

export const getProgressSessions = (limit = 20, offset = 0, role) => {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  if (role) params.set('role', role);
  return req(`/progress/sessions?${params.toString()}`);
};

export const getProgressCompareLatest = () => req('/progress/compare');
export const getProgressCompareSession = (sessionId) => req(`/progress/compare/${sessionId}`);
export const getProgressStats = () => req('/progress/stats');
export const getProgressTrends = (limit = 30) => req(`/progress/trends?limit=${limit}`);
export const getProgressWeaknesses = (limit = 50) => req(`/progress/weaknesses?limit=${limit}`);
export const getProgressReport = (limit = 50) => req(`/progress/report?limit=${limit}`, { method: 'POST' });
export const saveProgressReport = (report) => req('/progress/save', { method: 'POST', body: JSON.stringify(report) });

export const uploadDocumentCV = (file, meta = {}) => {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('doc_type', meta.doc_type || 'cv');
  fd.append('role', meta.role || '');
  fd.append('industry', meta.industry || '');
  fd.append('candidate_name', meta.candidate_name || '');
  return upload('/documents/upload', fd);
};

export const getMCPConnectors = () => req('/mcp/connectors');
export const initMCPOAuth = (connector) => req(`/mcp/oauth/init/${connector}`);
export const removeMCPConnection = (connector) => req(`/mcp/connections/${connector}`, { method: 'DELETE' });
export const toggleMCPConnection = (connector, enabled) =>
  req(`/mcp/connections/${connector}/toggle`, { method: 'PATCH', body: JSON.stringify({ enabled }) });
export const setMCPApiKey = (connector, apiKey) =>
  req(`/mcp/connections/${connector}/api-key`, { method: 'POST', body: JSON.stringify({ api_key: apiKey }) });
export const registerAgentHireMCP = (countryCode = 'US') =>
  req('/mcp/connections/agenthire/register', {
    method: 'POST',
    body: JSON.stringify({ type: 'CANDIDATE', country_code: countryCode }),
  });
export const setMCPOAuthToken = (connector, accessToken, expiresIn = 3600) =>
  req(`/mcp/connections/${connector}/oauth-token`, {
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken, expires_in: expiresIn }),
  });

export const getDashboardSummary = (opts = {}) => {
  const params = new URLSearchParams();
  if (opts.refreshMcp) params.set('refresh_mcp', 'true');
  const suffix = params.toString() ? `?${params.toString()}` : '';
  return req(`/dashboard/summary${suffix}`, { timeoutMs: opts.refreshMcp ? 70000 : 45000 });
};
export const getDashboardGmailMessage = (messageId) => req(`/dashboard/gmail/messages/${encodeURIComponent(messageId)}`, { timeoutMs: 30000 });
export const getDashboardSessionHistory = (days = 30) => req(`/dashboard/sessions/history?days=${encodeURIComponent(days)}`, { timeoutMs: 30000 });
export const scheduleDashboardSession = (body) =>
  req('/dashboard/sessions/schedule', {
    method: 'POST',
    body: JSON.stringify(body),
    timeoutMs: 45000,
  });
