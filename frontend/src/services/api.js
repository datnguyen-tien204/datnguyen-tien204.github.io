export { WS_BASE, getToken, setToken, clearToken, withWsToken } from './core/http';
export * from './auth/api_auth';
export * from './dashboard/api_dashboard';
export * from './learning_path/api_learning_path';
export { enrollLearningPath } from './learning_path/api_learning_path';

import { BASE, USE_MOCK_DATA, mockId, mockResolve, req, upload } from './core/http';

// Courses
export const getCourses = (params = {}) => {
  const searchParams = new URLSearchParams(params);
  return req(`/courses?${searchParams.toString()}`);
};
export const getCourse = (courseId) => req(`/courses/${courseId}`);
export const getCourseDetail = (courseId) => req(`/courses/${courseId}/detail`);
export const getCourseDetailBasic = (courseId) => req(`/courses/${courseId}`);
export const getCourseCurriculum = (courseId) => req(`/courses/${courseId}/curriculum`);
export const getCourseReviews = (courseId, params = {}) => {
  const searchParams = new URLSearchParams(params);
  return req(`/courses/${courseId}/reviews?${searchParams.toString()}`);
};
export const createCourseReview = (courseId, data) =>
  req(`/courses/${courseId}/reviews`, { method: 'POST', body: JSON.stringify(data) });
export const createCourse = (data) => req('/courses', { method: 'POST', body: JSON.stringify(data) });
export const updateCourse = (courseId, data) => req(`/courses/${courseId}`, { method: 'PUT', body: JSON.stringify(data) });
export const enrollCourse = (courseId) => req(`/courses/${courseId}/enroll`, { method: 'POST' });
export const getCourseStats = (courseId) => req(`/courses/${courseId}/stats`);
export const getMyEnrollments = () => req('/courses/users/me/enrollments');

// Instructors
export const getInstructors = () => req('/instructors');
export const getInstructorProfile = (userId) => req(`/instructors/${userId}`);
export const getInstructorReviews = (userId, limit = 20) => req(`/instructors/${userId}/reviews?limit=${limit}`);
export const createInstructorReview = (userId, data) => req(`/instructors/${userId}/reviews`, { method: 'POST', body: JSON.stringify(data) });

// Admin
export const getAdminOverview = () => req('/admin/analytics/overview');
export const getAdminPaths = () => req('/admin/analytics/paths');
export const getAdminUsers = () => req('/admin/users');
export const promoteToInstructor = (userId) => req(`/admin/users/${userId}/promote-instructor`, { method: 'POST' });

// Notifications (user)
export const getNotifications = (limit = 30) => req(`/notifications?limit=${limit}`);
export const getNotificationUnreadCount = () => req('/notifications/unread-count');
export const markNotificationRead = (id) => req(`/notifications/${id}/read`, { method: 'POST' });
export const markAllNotificationsRead = () => req('/notifications/read-all', { method: 'POST' });

// Notifications (admin)
export const getAdminNotifications = () => req('/notifications/admin/list');
export const createAdminNotification = (data) => req('/notifications/admin/create', { method: 'POST', body: JSON.stringify(data) });
export const deleteAdminNotification = (id) => req(`/notifications/admin/${id}`, { method: 'DELETE' });

// Import
export const importLessons = (formData) => upload('/admin/import/lessons', formData);
export const getImportTemplate = () => `${BASE}/admin/import/template`;

// Learning Analytics
export const getDailyAnalytics = (days = 30) => req(`/analytics/daily?days=${days}`);
export const getStrengthWeakness = () => req('/analytics/strength-weakness');
export const getPeerComparison = () => req('/analytics/peer-comparison');
export const getStreakCalendar = (weeks = 12) => req(`/analytics/streaks?weeks=${weeks}`);
export const getPredictedCompletion = (pathId) => req(`/analytics/predicted-completion/${pathId}`);
export const getLearningActivity = () => req('/analytics/activity');
export const trackLearningActivity = (data) => req('/analytics/track', { method: 'POST', body: JSON.stringify(data) });

// Quiz Engine
export const getQuizBanks = (params = {}) => {
  if (USE_MOCK_DATA) {
    return mockResolve([
      {
        id: '1',
        name: 'React Fundamentals',
        description: 'Test your knowledge of React basics, hooks, and best practices.',
        question_count: 25,
        time_limit: 15,
        difficulty: 'intermediate',
        category: 'Frontend',
      },
      {
        id: '2',
        name: 'System Design Basics',
        description: 'Essential system design concepts for interview preparation.',
        question_count: 20,
        time_limit: 20,
        difficulty: 'advanced',
        category: 'System Design',
      },
    ]);
  }
  return req('/quiz/banks', { params });
};
export const getQuizBank = (bankId) => {
  if (USE_MOCK_DATA) {
    return mockResolve({
      id: bankId,
      name: 'Quiz Bank',
      description: 'Quiz description',
      question_count: 10,
      time_limit: 15,
      difficulty: 'intermediate',
      questions: [],
    });
  }
  return req(`/quiz/banks/${bankId}`);
};
export const createQuizBank = (data) => USE_MOCK_DATA ? mockResolve({ id: mockId(), ...data }) : req('/quiz/banks', { method: 'POST', body: JSON.stringify(data) });
export const startQuizAttempt = (bankId) => USE_MOCK_DATA ? mockResolve({ attempt_id: mockId(), bank_id: bankId, started_at: new Date().toISOString() }) : req('/quiz/attempts/start', { method: 'POST', body: JSON.stringify({ bank_id: bankId }) });
export const submitQuizAnswer = (attemptId, questionId, selectedIds, shortAnswerText = '') =>
  req('/quiz/attempts/answer', { method: 'POST', body: JSON.stringify({ attempt_id: attemptId, question_id: questionId, selected_answer_ids: selectedIds, short_answer_text: shortAnswerText }) });
export const submitQuizAttempt = (attemptId) =>
  req('/quiz/attempts/submit', { method: 'POST', body: JSON.stringify({ attempt_id: attemptId }) });
export const getQuizAttemptReview = (attemptId) => req(`/quiz/attempts/${attemptId}/review`);
export const getQuizHistory = (bankId = null) => USE_MOCK_DATA
  ? mockResolve([
    { id: '1', bank_name: 'React Fundamentals', score: 85, total: 25, time_spent: 12, completed_at: '2024-01-15' },
    { id: '2', bank_name: 'JavaScript Patterns', score: 95, total: 15, time_spent: 8, completed_at: '2024-01-14' },
  ])
  : req(`/quiz/attempts/history${bankId ? `?bank_id=${bankId}` : ''}`);
export const getQuizStats = () => USE_MOCK_DATA
  ? mockResolve({ total_quizzes: 12, average_score: 78, total_time_spent: 180, streaks: 5 })
  : req('/quiz/stats');

// Search
const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });
  const query = searchParams.toString();
  return query ? `?${query}` : '';
};

export const globalSearch = (queryOrParams = {}) => USE_MOCK_DATA
  ? mockResolve({
    paths: [
      { id: 101, title: 'Frontend Developer Path', description: 'Master frontend development with React and modern tools' },
      { id: 102, title: 'Backend System Design', description: 'Learn system design for backend interviews' },
    ],
    courses: [{ id: 201, title: 'React Fundamentals', description: 'Learn React from scratch' }],
    sessions: [{ id: 301, title: 'React Interview Practice', role: 'Frontend Developer' }],
  })
  : req(`/search${buildQueryString(typeof queryOrParams === 'string' ? { q: queryOrParams } : queryOrParams)}`);
export const getSearchSuggestions = (query) => USE_MOCK_DATA
  ? mockResolve([
    'React hooks best practices',
    'System design interview',
    'Behavioral questions',
    'Python async await',
    'JavaScript fundamentals',
  ].filter((s) => s.toLowerCase().includes(query.toLowerCase())))
  : req(`/search/suggestions${buildQueryString({ q: query })}`);
export const searchPaths = (params = {}) => USE_MOCK_DATA
  ? mockResolve([{ id: 101, title: 'Frontend Developer Path', description: 'Master frontend development' }])
  : req(`/search/paths${buildQueryString(params)}`);
export const searchCourses = (params = {}) => USE_MOCK_DATA
  ? mockResolve([{ id: 201, title: 'React Fundamentals', description: 'Learn React from scratch' }])
  : req(`/search/courses${buildQueryString(params)}`);
export const getSearchHistory = (limit = 10) => req(`/search/history${buildQueryString({ limit })}`);

// Forum
export const getForumThreads = (params = {}) => req('/forum/threads', { params });
export const getForumThread = (threadId) => req(`/forum/threads/${threadId}`);
export const createForumThread = (data) => req('/forum/threads', { method: 'POST', body: JSON.stringify(data) });
export const updateForumThread = (threadId, data) => req(`/forum/threads/${threadId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteForumThread = (threadId) => req(`/forum/threads/${threadId}`, { method: 'DELETE' });
export const createForumReply = (threadId, data) => req(`/forum/threads/${threadId}/replies`, { method: 'POST', body: JSON.stringify(data) });
export const acceptForumReply = (replyId) => req(`/forum/replies/${replyId}/accept`, { method: 'POST' });
export const voteForumItem = (targetId, targetType, voteType) =>
  req(`/forum/votes/${targetType}/${targetId}`, { method: 'POST', body: JSON.stringify({ vote_type: voteType }) });

// Notes & Bookmarks
export const getBookmarks = (params = {}) => {
  const searchParams = new URLSearchParams(params);
  return req(`/notes/bookmarks?${searchParams.toString()}`);
};
export const addBookmark = (targetId, bookmarkType, title = '', notes = '') =>
  req('/notes/bookmarks', { method: 'POST', body: JSON.stringify({ target_id: targetId, bookmark_type: bookmarkType, title, notes }) });
export const removeBookmark = (bookmarkId) => req(`/notes/bookmarks/${bookmarkId}`, { method: 'DELETE' });
export const getNotes = (params = {}) => {
  const searchParams = new URLSearchParams(params);
  return req(`/notes?${searchParams.toString()}`);
};
export const getNotesTree = () => req('/notes/tree');
export const createNote = (data) => req('/notes', { method: 'POST', body: JSON.stringify(data) });
export const updateNote = (noteId, data) => req(`/notes/${noteId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteNote = (noteId) => req(`/notes/${noteId}`, { method: 'DELETE' });
export const assistNoteAnswer = (data) => req('/notes/assist', { method: 'POST', body: JSON.stringify(data), timeoutMs: 60000 });
export const getHighlights = (params = {}) => req('/notes/highlights', { params });
export const addHighlight = (data) => req('/notes/highlights', { method: 'POST', body: JSON.stringify(data) });
export const removeHighlight = (highlightId) => req(`/notes/highlights/${highlightId}`, { method: 'DELETE' });

// Assignments
export const getAssignments = (params = {}) => req('/assignments', { params });
export const createAssignment = (data) => req('/assignments', { method: 'POST', body: JSON.stringify(data) });
export const submitAssignment = (assignmentId, data) => req(`/assignments/${assignmentId}/submit`, { method: 'POST', body: JSON.stringify(data) });
export const getMySubmission = (assignmentId) => req(`/assignments/${assignmentId}/submissions`);

// Subscriptions
export const getMySubscription = () => req('/subscriptions/me');
export const getPricingPlans = () => req('/subscriptions/plans');
export const upgradeSubscription = (tier, billingCycle) =>
  req('/subscriptions/upgrade', { method: 'POST', body: JSON.stringify({ tier, billing_cycle: billingCycle }) });
export const createMomoPayment = (data) =>
  req('/subscriptions/momo/create', { method: 'POST', body: JSON.stringify(data), timeoutMs: 30000 });
export const getMomoPaymentStatus = (orderId) => req(`/subscriptions/momo/status/${encodeURIComponent(orderId)}`);
export const getMomoQrImageUrl = (orderId, token = '') => {
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  return `${BASE}/subscriptions/momo/qr/${encodeURIComponent(orderId)}${query}`;
};
export const checkPathAccess = (pathId) => req(`/subscriptions/access/${pathId}`);
export const grantPathAccess = (data) => req('/subscriptions/access/grant', { method: 'POST', body: JSON.stringify(data) });
export const createShare = (pathId, maxUses = 0) =>
  req(`/subscriptions/shares?path_id=${encodeURIComponent(pathId)}&max_uses=${encodeURIComponent(maxUses)}`, { method: 'POST' });
export const redeemShare = (code) => req('/subscriptions/shares/redeem', { method: 'POST', body: JSON.stringify({ share_code: code }) });
export const getShareLinks = (pathId) => req(`/subscriptions/shares/${pathId}`);
