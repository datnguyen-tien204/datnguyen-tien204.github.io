import { beforeEach, describe, expect, it, vi } from 'vitest';

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('frontend API route regression coverage', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.mocked(fetch).mockReset();
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ ok: true }));
  });

  it.each([
    ['getCourses', () => import('../../../services/api').then((api) => api.getCourses({ q: 'react', page: 2 })), '/courses?q=react&page=2'],
    ['getCourse', () => import('../../../services/api').then((api) => api.getCourse('course-1')), '/courses/course-1'],
    ['getCourseDetail', () => import('../../../services/api').then((api) => api.getCourseDetail('course-1')), '/courses/course-1/detail'],
    ['getCourseCurriculum', () => import('../../../services/api').then((api) => api.getCourseCurriculum('course-1')), '/courses/course-1/curriculum'],
    ['getInstructorReviews', () => import('../../../services/api').then((api) => api.getInstructorReviews('user-1', 50)), '/instructors/user-1/reviews?limit=50'],
    ['getDailyAnalytics', () => import('../../../services/api').then((api) => api.getDailyAnalytics(7)), '/analytics/daily?days=7'],
    ['getPredictedCompletion', () => import('../../../services/api').then((api) => api.getPredictedCompletion('path-1')), '/analytics/predicted-completion/path-1'],
    ['getQuizAttemptReview', () => import('../../../services/api').then((api) => api.getQuizAttemptReview('attempt-1')), '/quiz/attempts/attempt-1/review'],
    ['getBookmarksWithParams', () => import('../../../services/api').then((api) => api.getBookmarks({ type: 'lesson', limit: 10 })), '/notes/bookmarks?type=lesson&limit=10'],
    ['getNotesWithParams', () => import('../../../services/api').then((api) => api.getNotes({ target_id: 'lesson-1' })), '/notes?target_id=lesson-1'],
    ['checkPathAccess', () => import('../../../services/api').then((api) => api.checkPathAccess('path-1')), '/subscriptions/access/path-1'],
    ['getShareLinks', () => import('../../../services/api').then((api) => api.getShareLinks('path-1')), '/subscriptions/shares/path-1'],
  ])('%s builds the expected request path', async (_name, callApi, expectedPath) => {
    await callApi();

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(expectedPath),
      expect.any(Object),
    );
  });

  it.each([
    ['createCourseReview', () => import('../../../services/api').then((api) => api.createCourseReview('course-1', { rating: 5 })), '/courses/course-1/reviews', 'POST', { rating: 5 }],
    ['createCourse', () => import('../../../services/api').then((api) => api.createCourse({ title: 'Course' })), '/courses', 'POST', { title: 'Course' }],
    ['updateCourse', () => import('../../../services/api').then((api) => api.updateCourse('course-1', { title: 'Updated' })), '/courses/course-1', 'PUT', { title: 'Updated' }],
    ['enrollCourse', () => import('../../../services/api').then((api) => api.enrollCourse('course-1')), '/courses/course-1/enroll', 'POST', undefined],
    ['trackLearningActivity', () => import('../../../services/api').then((api) => api.trackLearningActivity({ event: 'watch' })), '/analytics/track', 'POST', { event: 'watch' }],
    ['submitQuizAnswer', () => import('../../../services/api').then((api) => api.submitQuizAnswer('attempt-1', 'q1', ['a1'])), '/quiz/attempts/answer', 'POST', { attempt_id: 'attempt-1', question_id: 'q1', selected_answer_ids: ['a1'], short_answer_text: '' }],
    ['submitQuizAttempt', () => import('../../../services/api').then((api) => api.submitQuizAttempt('attempt-1')), '/quiz/attempts/submit', 'POST', undefined],
    ['createForumThread', () => import('../../../services/api').then((api) => api.createForumThread({ title: 'Thread' })), '/forum/threads', 'POST', { title: 'Thread' }],
    ['updateForumThread', () => import('../../../services/api').then((api) => api.updateForumThread('thread-1', { title: 'Updated' })), '/forum/threads/thread-1', 'PUT', { title: 'Updated' }],
    ['deleteForumThread', () => import('../../../services/api').then((api) => api.deleteForumThread('thread-1')), '/forum/threads/thread-1', 'DELETE', undefined],
    ['addBookmark', () => import('../../../services/api').then((api) => api.addBookmark('lesson-1', 'lesson', 'Title', 'Note')), '/notes/bookmarks', 'POST', { target_id: 'lesson-1', bookmark_type: 'lesson', title: 'Title', notes: 'Note' }],
    ['removeBookmark', () => import('../../../services/api').then((api) => api.removeBookmark('bookmark-1')), '/notes/bookmarks/bookmark-1', 'DELETE', undefined],
    ['createNote', () => import('../../../services/api').then((api) => api.createNote({ content: 'Note' })), '/notes', 'POST', { content: 'Note' }],
    ['updateNote', () => import('../../../services/api').then((api) => api.updateNote('note-1', { content: 'Updated' })), '/notes/note-1', 'PUT', { content: 'Updated' }],
    ['deleteNote', () => import('../../../services/api').then((api) => api.deleteNote('note-1')), '/notes/note-1', 'DELETE', undefined],
    ['upgradeSubscription', () => import('../../../services/api').then((api) => api.upgradeSubscription('pro', 'monthly')), '/subscriptions/upgrade', 'POST', { tier: 'pro', billing_cycle: 'monthly' }],
    ['redeemShare', () => import('../../../services/api').then((api) => api.redeemShare('ABC123')), '/subscriptions/shares/redeem', 'POST', { share_code: 'ABC123' }],
  ])('%s sends expected method and payload', async (_name, callApi, expectedPath, method, body) => {
    await callApi();

    const [url, options] = vi.mocked(fetch).mock.calls.at(-1)!;
    expect(String(url)).toContain(expectedPath);
    expect(options).toEqual(expect.objectContaining({ method }));
    if (body !== undefined) {
      expect(JSON.parse(String((options as RequestInit).body))).toEqual(body);
    }
  });

  it('getImportTemplate exposes direct backend URL without fetch', async () => {
    const api = await import('../../../services/api');

    expect(api.getImportTemplate()).toContain('/admin/import/template');
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['getQuizHistoryWithBank', () => import('../../../services/api').then((api) => api.getQuizHistory('bank-1'))],
    ['getSearchSuggestionsEncodesQuery', () => import('../../../services/api').then((api) => api.getSearchSuggestions('system design'))],
  ])('%s returns mock-mode data without network calls when mock data is enabled', async (_name, callApi) => {
    vi.stubEnv('VITE_USE_MOCK_DATA', 'true');
    vi.resetModules();
    vi.mocked(fetch).mockReset();

    const result = await callApi();

    expect(result).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
});
