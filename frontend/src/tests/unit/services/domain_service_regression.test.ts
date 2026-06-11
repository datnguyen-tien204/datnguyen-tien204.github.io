import { beforeEach, describe, expect, it, vi } from 'vitest';

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function expectFetchPath(
  callApi: () => Promise<unknown>,
  expectedPath: string,
  expectedMethod = 'GET',
  expectedBody?: unknown,
) {
  await callApi();

  const [url, options] = vi.mocked(fetch).mock.calls.at(-1)!;
  expect(String(url)).toContain(expectedPath);
  expect((options as RequestInit)?.method || 'GET').toBe(expectedMethod);
  if (expectedBody !== undefined) {
    expect(JSON.parse(String((options as RequestInit).body))).toEqual(expectedBody);
  }
}

describe('domain service regression coverage beyond the core API barrel', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ ok: true }));
    localStorage.clear();
  });

  it.each([
    ['authUpdateMe', () => import('../../../services/auth/api_auth').then((api) => api.authUpdateMe({ full_name: 'Dat' })), '/auth/me', 'PUT', { full_name: 'Dat' }],
    ['authEvaluateCV', () => import('../../../services/auth/api_auth').then((api) => api.authEvaluateCV()), '/auth/me/cv/evaluate', 'POST', undefined],
    ['createSession', () => import('../../../services/dashboard/api_dashboard').then((api) => api.createSession({ target_role: 'SWE' })), '/sessions/', 'POST', { target_role: 'SWE' }],
    ['createQuickSession', () => import('../../../services/dashboard/api_dashboard').then((api) => api.createQuickSession({ mode: 'fast' })), '/sessions/quick', 'POST', { mode: 'fast' }],
    ['deleteSession', () => import('../../../services/dashboard/api_dashboard').then((api) => api.deleteSession('s1')), '/sessions/s1', 'DELETE', undefined],
    ['endSession', () => import('../../../services/dashboard/api_dashboard').then((api) => api.endSession('s1')), '/interview/s1/end', 'POST', undefined],
    ['createReport', () => import('../../../services/dashboard/api_dashboard').then((api) => api.createReport('s1')), '/report/s1', 'POST', undefined],
    ['savePracticeReport', () => import('../../../services/dashboard/api_dashboard').then((api) => api.savePracticeReport('s1')), '/practice/report/s1/save', 'POST', undefined],
    ['saveProgressReport', () => import('../../../services/dashboard/api_dashboard').then((api) => api.saveProgressReport({ score: 8 })), '/progress/save', 'POST', { score: 8 }],
    ['toggleMCPConnection', () => import('../../../services/dashboard/api_dashboard').then((api) => api.toggleMCPConnection('github', false)), '/mcp/connections/github/toggle', 'PATCH', { enabled: false }],
    ['setMCPApiKey', () => import('../../../services/dashboard/api_dashboard').then((api) => api.setMCPApiKey('gmail', 'secret')), '/mcp/connections/gmail/api-key', 'POST', { api_key: 'secret' }],
    ['registerAgentHireMCP', () => import('../../../services/dashboard/api_dashboard').then((api) => api.registerAgentHireMCP('VN')), '/mcp/connections/agenthire/register', 'POST', { type: 'CANDIDATE', country_code: 'VN' }],
    ['setMCPOAuthToken', () => import('../../../services/dashboard/api_dashboard').then((api) => api.setMCPOAuthToken('outlook', 'token', 99)), '/mcp/connections/outlook/oauth-token', 'POST', { access_token: 'token', expires_in: 99 }],
    ['startPracticeTopic', () => import('../../../services/learning_path/api_learning_path').then((api) => api.startPracticeTopic('t1', { n: 3 })), '/topics/t1/start', 'POST', { n: 3 }],
    ['saveTopicProgress', () => import('../../../services/learning_path/api_learning_path').then((api) => api.saveTopicProgress('t1', { score: 7 })), '/topics/t1/save', 'POST', { score: 7 }],
    ['generateTopicContext', () => import('../../../services/learning_path/api_learning_path').then((api) => api.generateTopicContext({ query: 'react' })), '/topics/generate-from-search', 'POST', { query: 'react' }],
    ['createPracticeTopic', () => import('../../../services/learning_path/api_learning_path').then((api) => api.createPracticeTopic({ name: 'Behavioral' })), '/topics/', 'POST', { name: 'Behavioral' }],
    ['deletePracticeTopic', () => import('../../../services/learning_path/api_learning_path').then((api) => api.deletePracticeTopic('t1')), '/topics/t1', 'DELETE', undefined],
    ['generateLearningPath', () => import('../../../services/learning_path/api_learning_path').then((api) => api.generateLearningPath({ goal: 'SWE' })), '/learning-paths/generate', 'POST', { goal: 'SWE' }],
    ['updateLearningPath', () => import('../../../services/learning_path/api_learning_path').then((api) => api.updateLearningPath('p1', { name: 'Updated' })), '/learning-paths/p1', 'PUT', { name: 'Updated' }],
    ['deleteLearningPath', () => import('../../../services/learning_path/api_learning_path').then((api) => api.deleteLearningPath('p1')), '/learning-paths/p1', 'DELETE', undefined],
    ['addLesson', () => import('../../../services/learning_path/api_learning_path').then((api) => api.addLesson('p1', { title: 'Lesson' })), '/learning-paths/p1/lessons/', 'POST', { title: 'Lesson' }],
    ['updateLesson', () => import('../../../services/learning_path/api_learning_path').then((api) => api.updateLesson('p1', 'l1', { title: 'L2' })), '/learning-paths/p1/lessons/l1', 'PUT', { title: 'L2' }],
    ['deleteLesson', () => import('../../../services/learning_path/api_learning_path').then((api) => api.deleteLesson('p1', 'l1')), '/learning-paths/p1/lessons/l1', 'DELETE', undefined],
    ['addContent', () => import('../../../services/learning_path/api_learning_path').then((api) => api.addContent('p1', 'l1', { type: 'quiz' })), '/learning-paths/p1/lessons/l1/contents/', 'POST', { type: 'quiz' }],
    ['updateContent', () => import('../../../services/learning_path/api_learning_path').then((api) => api.updateContent('p1', 'l1', 'c1', { title: 'C' })), '/learning-paths/p1/lessons/l1/contents/c1', 'PUT', { title: 'C' }],
    ['deleteContent', () => import('../../../services/learning_path/api_learning_path').then((api) => api.deleteContent('p1', 'l1', 'c1')), '/learning-paths/p1/lessons/l1/contents/c1', 'DELETE', undefined],
    ['savePathProgress', () => import('../../../services/learning_path/api_learning_path').then((api) => api.savePathProgress('p1', { status: 'completed' })), '/learning-paths/p1/progress/', 'POST', { status: 'completed' }],
    ['saveLessonPracticeResult', () => import('../../../services/learning_path/api_learning_path').then((api) => api.saveLessonPracticeResult('l1', { score: 8 })), '/learning-paths/save-practice-result/l1', 'POST', { score: 8 }],
    ['updateLessonReview', () => import('../../../services/learning_path/api_learning_path').then((api) => api.updateLessonReview('r1', { rating: 4 })), '/learning-paths/reviews/r1', 'PUT', { rating: 4 }],
    ['deleteLessonReview', () => import('../../../services/learning_path/api_learning_path').then((api) => api.deleteLessonReview('r1')), '/learning-paths/reviews/r1', 'DELETE', undefined],
    ['submitSpacedReview', () => import('../../../services/learning_path/api_learning_path').then((api) => api.submitSpacedReview({ item_id: 'x' })), '/spaced-repetition/review', 'POST', { item_id: 'x' }],
    ['addToSpacedQueue', () => import('../../../services/learning_path/api_learning_path').then((api) => api.addToSpacedQueue({ lesson_id: 'l1' })), '/spaced-repetition/add', 'POST', { lesson_id: 'l1' }],
    ['updateGamificationStreak', () => import('../../../services/learning_path/api_learning_path').then((api) => api.updateGamificationStreak({ activity: 'lesson' })), '/gamification/streak/update', 'POST', { activity: 'lesson' }],
    ['saveReflectionJournal', () => import('../../../services/learning_path/api_learning_path').then((api) => api.saveReflectionJournal({ text: 'Today' })), '/spaced-repetition/reflection', 'POST', { text: 'Today' }],
  ])('%s preserves route, method and payload contracts', async (_name, callApi, path, method, body) => {
    await expectFetchPath(callApi, path, method, body);
  });

  it.each([
    ['getProgressSummary default', () => import('../../../services/dashboard/api_dashboard').then((api) => api.getProgressSummary()), '/progress/summary?limit=50'],
    ['getProgressSummary role', () => import('../../../services/dashboard/api_dashboard').then((api) => api.getProgressSummary(10, 'SWE')), '/progress/summary?limit=10&role=SWE'],
    ['getProgressSessions role', () => import('../../../services/dashboard/api_dashboard').then((api) => api.getProgressSessions(7, 14, 'PM')), '/progress/sessions?limit=7&offset=14&role=PM'],
    ['getProgressTrends', () => import('../../../services/dashboard/api_dashboard').then((api) => api.getProgressTrends(3)), '/progress/trends?limit=3'],
    ['getProgressWeaknesses', () => import('../../../services/dashboard/api_dashboard').then((api) => api.getProgressWeaknesses(4)), '/progress/weaknesses?limit=4'],
    ['getLearningPathCatalog encoded params', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLearningPathCatalog({ q: 'system design', level: 'hard' })), '/learning-paths/catalog?q=system+design&level=hard'],
    ['getForgettingCurve', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getForgettingCurve(45)), '/spaced-repetition/forgetting-curve?days=45'],
    ['getSpacedForecast', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getSpacedForecast(14)), '/spaced-repetition/forecast?days=14'],
    ['getReflectionJournals', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getReflectionJournals(5)), '/spaced-repetition/reflection?limit=5'],
  ])('%s preserves query-string contracts', async (_name, callApi, path) => {
    await expectFetchPath(callApi, path);
  });

  it('authUploadCV uses multipart upload with the provided file', async () => {
    const { authUploadCV } = await import('../../../services/auth/api_auth');
    const file = new File(['cv'], 'cv.pdf', { type: 'application/pdf' });

    await authUploadCV(file);

    const [url, options] = vi.mocked(fetch).mock.calls.at(-1)!;
    expect(String(url)).toContain('/auth/me/cv');
    expect((options as RequestInit).method).toBe('POST');
    expect((options as RequestInit).body).toBeInstanceOf(FormData);
    expect(((options as RequestInit).body as FormData).get('file')).toBe(file);
  });

  it('uploadDocumentCV includes every metadata field in FormData', async () => {
    const { uploadDocumentCV } = await import('../../../services/dashboard/api_dashboard');
    const file = new File(['cv'], 'cv.pdf', { type: 'application/pdf' });

    await uploadDocumentCV(file, {
      doc_type: 'resume',
      role: 'SWE',
      industry: 'AI',
      candidate_name: 'Dat',
    });

    const [, options] = vi.mocked(fetch).mock.calls.at(-1)!;
    const body = (options as RequestInit).body as FormData;
    expect(body.get('file')).toBe(file);
    expect(body.get('doc_type')).toBe('resume');
    expect(body.get('role')).toBe('SWE');
    expect(body.get('industry')).toBe('AI');
    expect(body.get('candidate_name')).toBe('Dat');
  });

  it.each([
    ['getLearningPaths', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLearningPaths()), 'paths'],
    ['getLearningPathDetail fallback', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLearningPathDetail(999)), 'lessons'],
    ['getLearningPathInProgress mock section', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLearningPathInProgress(101, 'week 1')), 'current_section_slug'],
    ['getLesson mock contents', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLesson(101, 1001)), 'contents'],
    ['getLessonReviews mock contents', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getLessonReviews(101, 1001, 'helpful', 2)), 'reviews'],
    ['enrollLearningPath', () => import('../../../services/learning_path/api_learning_path').then((api) => api.enrollLearningPath(101)), 'enrolled'],
    ['saveLessonProgress', () => import('../../../services/learning_path/api_learning_path').then((api) => api.saveLessonProgress(101, 1001, { status: 'completed' })), 'ok'],
    ['startLessonPractice', () => import('../../../services/learning_path/api_learning_path').then((api) => api.startLessonPractice(101, 1001, { mode: 'practice' })), 'session_id'],
    ['getGamificationStreak', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getGamificationStreak()), 'current_streak'],
    ['getGamificationBadges', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getGamificationBadges()), '0'],
    ['getGamificationStats', () => import('../../../services/learning_path/api_learning_path').then((api) => api.getGamificationStats()), 'total_xp'],
  ])('%s returns stable mock-mode data without backend dependency', async (_name, callApi, key) => {
    vi.stubEnv('VITE_USE_MOCK_DATA', 'true');
    vi.resetModules();
    vi.mocked(fetch).mockReset();

    const result = await callApi();

    if (Array.isArray(result)) {
      expect(result[Number(key)]).toBeTruthy();
    } else {
      expect((result as Record<string, unknown>)[key]).toBeTruthy();
    }
  });
});
