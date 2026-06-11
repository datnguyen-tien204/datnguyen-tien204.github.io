import { BASE, USE_MOCK_DATA, getToken, mockId, mockResolve, req } from '../core/http';

// Practice topics
export const getPracticeTopics = () => req('/topics/');
export const getPracticeTopic = (topicId) => req(`/topics/${topicId}`);
export const getPracticeTopicRecommendations = () => req('/topics/recommendations');
export const getPracticeTopicsSummary = () => req('/topics/summary');
export const getTopicProgress = (topicId) => req(`/topics/${topicId}/progress`);
export const startPracticeTopic = (topicId, data = {}) =>
  req(`/topics/${topicId}/start`, { method: 'POST', body: JSON.stringify(data) });
export const saveTopicProgress = (topicId, data = {}) =>
  req(`/topics/${topicId}/save`, { method: 'POST', body: JSON.stringify(data) });
export const generateTopicContext = (data) =>
  req('/topics/generate-from-search', { method: 'POST', body: JSON.stringify(data) });
export const createPracticeTopic = (data) =>
  req('/topics/', { method: 'POST', body: JSON.stringify(data) });
export const deletePracticeTopic = (topicId) => req(`/topics/${topicId}`, { method: 'DELETE' });

// Learning paths
const MOCK_LEARNING_PATHS = [
  {
    path: {
      path_id: 101,
      name: 'Frontend Interview Foundations',
      description: 'Core frontend interview path: JS, React, system thinking, and communication.',
      category: 'technical',
      estimated_hours: 8,
      source: 'system',
      color: '#4f46e5',
    },
    progress: { status: 'in_progress' },
    total_lessons: 4,
    completed_lessons: 1,
  },
  {
    path: {
      path_id: 102,
      name: 'Behavioral Interview Mastery',
      description: 'STAR method, storytelling, conflict, leadership, and impact articulation.',
      category: 'behavioral',
      estimated_hours: 6,
      source: 'system',
      color: '#0ea5e9',
    },
    progress: { status: 'not_started' },
    total_lessons: 3,
    completed_lessons: 0,
  },
  {
    path: {
      path_id: 103,
      name: 'Product Case Communication',
      description: 'Structured thinking and communication for product/cross-functional interviews.',
      category: 'communication',
      estimated_hours: 5,
      source: 'custom',
      color: '#10b981',
    },
    progress: { status: 'completed' },
    total_lessons: 3,
    completed_lessons: 3,
  },
];

function makeLesson(lessonId, title, lessonType, minutes, unlocked = true, completed = false) {
  return {
    lesson: {
      lesson_id: lessonId,
      title,
      lesson_type: lessonType,
      estimated_minutes: minutes,
      description: `${title} lesson content and guided practice.`,
      prereq_lesson_id: null,
    },
    progress: { status: completed ? 'completed' : unlocked ? 'in_progress' : 'not_started' },
    is_unlocked: unlocked,
    is_completed: completed,
  };
}

const MOCK_PATH_DETAIL = {
  101: {
    path: MOCK_LEARNING_PATHS[0].path,
    progress: { status: 'in_progress' },
    total_lessons: 4,
    completed_lessons: 1,
    lessons: [
      makeLesson(1001, 'Modern JavaScript Deep Dive', 'video_theory', 18, true, true),
      makeLesson(1002, 'React State & Rendering Patterns', 'video_theory', 24),
      makeLesson(1003, 'Frontend Architecture Exercise', 'practice_only', 20),
      makeLesson(1004, 'Interview Summary & Retrospective', 'summary_synthesis', 12),
    ],
  },
  102: {
    path: MOCK_LEARNING_PATHS[1].path,
    progress: { status: 'not_started' },
    total_lessons: 3,
    completed_lessons: 0,
    lessons: [
      makeLesson(2001, 'STAR Method Basics', 'video_theory', 14),
      makeLesson(2002, 'Conflict & Ownership Stories', 'practice_only', 16),
      makeLesson(2003, 'Leadership Reflection', 'summary_synthesis', 10),
    ],
  },
  103: {
    path: MOCK_LEARNING_PATHS[2].path,
    progress: { status: 'completed' },
    total_lessons: 3,
    completed_lessons: 3,
    lessons: [
      makeLesson(3001, 'Case Framing', 'video_theory', 12, true, true),
      makeLesson(3002, 'Answer Structure', 'practice_only', 15, true, true),
      makeLesson(3003, 'Communication Checklist', 'summary_synthesis', 10, true, true),
    ],
  },
};

function mockLessonContents(lessonId) {
  return {
    lesson_id: lessonId,
    contents: [
      {
        content_id: `${lessonId}-video`,
        content_type: 'video_url',
        content_data: {
          title: 'Lesson video',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          duration_seconds: 600,
        },
      },
      {
        content_id: `${lessonId}-practice`,
        content_type: 'practice_exercise',
        content_data: {
          difficulty: 'medium',
          n_questions: 3,
          questions: [
            'How would you break down this problem?',
            'What tradeoff would you accept here?',
            'How would you communicate this decision?',
          ],
        },
      },
      {
        content_id: `${lessonId}-summary`,
        content_type: 'summary_note',
        content_data: {
          notes: 'Key takeaway summary for this lesson.',
          key_points: ['Know the core concept', 'Use a clear structure', 'Close with tradeoffs'],
        },
      },
    ],
  };
}

function mockReviews(lessonId) {
  return {
    reviews: [
      {
        review_id: `${lessonId}-r1`,
        user_name: 'Mock Learner',
        rating: 5,
        review_text: 'Nội dung rõ ràng, dễ follow.',
        created_at: new Date().toISOString(),
        helpful_count: 4,
        user_has_voted_helpful: false,
      },
      {
        review_id: `${lessonId}-r2`,
        user_name: 'Frontend Dev',
        rating: 4,
        review_text: 'Practice section khá sát interview thực tế.',
        created_at: new Date().toISOString(),
        helpful_count: 2,
        user_has_voted_helpful: true,
      },
    ],
    total: 2,
  };
}

export const getLearningPaths = (opts = {}) => {
  if (USE_MOCK_DATA) {
    const paths = MOCK_LEARNING_PATHS;
    return mockResolve({
      paths,
      in_progress_paths: paths.filter((p) => p.progress?.status === 'in_progress').length,
      completed_paths: paths.filter((p) => p.progress?.status === 'completed').length,
      total_custom_paths: paths.filter((p) => p.path?.source === 'custom').length,
    });
  }
  return req('/learning-paths/', opts);
};

export const getLearningPathDetail = (pathId) => {
  if (USE_MOCK_DATA) return mockResolve(MOCK_PATH_DETAIL[pathId] || MOCK_PATH_DETAIL[101]);
  return reqCached(`/learning-paths/${pathId}`);
};

export const getLearningPath = (pathId) => getLearningPathDetail(pathId);

export const getLearningPathInProgress = (pathId, sectionSlug = '') => {
  if (USE_MOCK_DATA) {
    const detail = MOCK_PATH_DETAIL[pathId] || MOCK_PATH_DETAIL[101];
    return mockResolve({
      path: detail.path,
      sections: [],
      current_section_slug: sectionSlug || 'overview',
      current_lesson_id: detail.lessons?.[0]?.lesson?.lesson_id || null,
      total_lessons: detail.total_lessons || 0,
      completed_lessons: detail.completed_lessons || 0,
      completion_percent: detail.total_lessons ? (detail.completed_lessons / detail.total_lessons) * 100 : 0,
    });
  }
  const params = sectionSlug ? `?section_slug=${encodeURIComponent(sectionSlug)}` : '';
  return req(`/learning-paths/${pathId}/in-progress${params}`);
};

export const createLearningPath = (data) => req('/learning-paths/', { method: 'POST', body: JSON.stringify(data) });
export const generateLearningPath = (data) => req('/learning-paths/generate', { method: 'POST', body: JSON.stringify(data), timeoutMs: 120000 });
export const updateLearningPath = (pathId, data) => req(`/learning-paths/${pathId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteLearningPath = (pathId) => req(`/learning-paths/${pathId}`, { method: 'DELETE' });
export const getLearningPathSummary = (opts = {}) => req('/learning-paths/summary', opts);
export const getLearningPathHome = (params = {}, opts = {}) => {
  const query = new URLSearchParams(params).toString();
  return req(`/learning-paths/home${query ? `?${query}` : ''}`, opts);
};
export const getLearningPathRecommendations = (opts = {}) => req('/learning-paths/recommendations', opts);
export const getLearningPathCatalog = (params = {}, opts = {}) => {
  const searchParams = new URLSearchParams(params);
  const query = searchParams.toString();
  return req(`/learning-paths/catalog${query ? `?${query}` : ''}`, opts);
};

const responseCache = new Map();
const pendingRequests = new Map();

function cloneCached(data) {
  if (typeof structuredClone === 'function') return structuredClone(data);
  return JSON.parse(JSON.stringify(data));
}

function cacheKey(path) {
  return `${getToken() || 'anon'}:${path}`;
}

function reqCached(path, opts = {}) {
  const key = cacheKey(path);
  if (responseCache.has(key)) return Promise.resolve(cloneCached(responseCache.get(key)));
  if (pendingRequests.has(key)) return pendingRequests.get(key).then((data) => cloneCached(data));
  const request = req(path, opts)
    .then((data) => {
      responseCache.set(key, data);
      return data;
    })
    .finally(() => pendingRequests.delete(key));
  pendingRequests.set(key, request);
  return request.then((data) => cloneCached(data));
}

export function primeLearningPathCache(path, data) {
  if (!path || !data) return;
  responseCache.set(cacheKey(path), data);
}

export function prefetchLearningPathDetail(pathId) {
  if (!pathId || USE_MOCK_DATA) return Promise.resolve(null);
  return reqCached(`/learning-paths/${pathId}`).catch(() => null);
}

export function prefetchLesson(pathId, lessonId) {
  if (!pathId || !lessonId || USE_MOCK_DATA) return Promise.resolve(null);
  return reqCached(`/learning-paths/${pathId}/lessons/${lessonId}`).catch(() => null);
}

export const addLesson = (pathId, data) => req(`/learning-paths/${pathId}/lessons/`, { method: 'POST', body: JSON.stringify(data) });
export const getLesson = (pathId, lessonId) => USE_MOCK_DATA ? mockResolve(mockLessonContents(lessonId)) : reqCached(`/learning-paths/${pathId}/lessons/${lessonId}`);
export const updateLesson = (pathId, lessonId, data) => req(`/learning-paths/${pathId}/lessons/${lessonId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteLesson = (pathId, lessonId) => req(`/learning-paths/${pathId}/lessons/${lessonId}`, { method: 'DELETE' });

export const addContent = (pathId, lessonId, data) => req(`/learning-paths/${pathId}/lessons/${lessonId}/contents/`, { method: 'POST', body: JSON.stringify(data) });
export const updateContent = (pathId, lessonId, contentId, data) => req(`/learning-paths/${pathId}/lessons/${lessonId}/contents/${contentId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteContent = (pathId, lessonId, contentId) => req(`/learning-paths/${pathId}/lessons/${lessonId}/contents/${contentId}`, { method: 'DELETE' });

export const savePathProgress = (pathId, data) => req(`/learning-paths/${pathId}/progress/`, { method: 'POST', body: JSON.stringify(data) });

export const enrollLearningPath = (pathId) => {
  if (USE_MOCK_DATA) {
    return mockResolve({ enrolled: true, path_id: pathId, message: 'Successfully enrolled' });
  }
  return req(`/learning-paths/${pathId}/enroll`, { method: 'POST' });
};
export const saveLessonProgress = (pathId, lessonId, data) =>
  (USE_MOCK_DATA ? mockResolve({ ok: true, path_id: pathId, lesson_id: lessonId, ...data }) : req(`/learning-paths/${pathId}/lessons/${lessonId}/progress/`, { method: 'POST', body: JSON.stringify(data) }));
export const startLessonPractice = (pathId, lessonId, data) =>
  (USE_MOCK_DATA ? mockResolve({ session_id: mockId(), path_id: pathId, lesson_id: lessonId, ...data }) : req(`/learning-paths/${pathId}/lessons/${lessonId}/practice/start`, { method: 'POST', body: JSON.stringify(data) }));
export const saveLessonPracticeResult = (lessonId, data) => req(`/learning-paths/save-practice-result/${lessonId}`, { method: 'POST', body: JSON.stringify(data) });

export const getVideoProgress = (pathId, lessonId) => req(`/learning-paths/${pathId}/lessons/${lessonId}/video-progress`);
export const saveVideoProgress = (pathId, lessonId, data) =>
  (USE_MOCK_DATA ? mockResolve({ ok: true, path_id: pathId, lesson_id: lessonId, ...data }) : req(`/learning-paths/${pathId}/lessons/${lessonId}/video-progress`, { method: 'POST', body: JSON.stringify(data) }));

export const getVideoNotes = (pathId, lessonId) =>
  (USE_MOCK_DATA ? mockResolve({ notes: [] }) : req(`/notes/video-notes?path_id=${encodeURIComponent(pathId)}&lesson_id=${encodeURIComponent(lessonId)}`));
export const saveVideoNote = (data) =>
  (USE_MOCK_DATA ? mockResolve({ note: { id: mockId(), ...data } }) : req('/notes/video-notes', { method: 'POST', body: JSON.stringify(data), timeoutMs: 30000 }));

export const getLessonReviews = (pathId, lessonId, sort = 'recent', page = 1) =>
  (USE_MOCK_DATA ? mockResolve(mockReviews(lessonId)) : req(`/learning-paths/${pathId}/lessons/${lessonId}/reviews?sort=${sort}&page=${page}`));
export const createLessonReview = (pathId, lessonId, data) =>
  (USE_MOCK_DATA ? mockResolve({ review_id: mockId(), path_id: pathId, lesson_id: lessonId, ...data }) : req(`/learning-paths/${pathId}/lessons/${lessonId}/reviews`, { method: 'POST', body: JSON.stringify(data) }));
export const updateLessonReview = (reviewId, data) => req(`/learning-paths/reviews/${reviewId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteLessonReview = (reviewId) => req(`/learning-paths/reviews/${reviewId}`, { method: 'DELETE' });
export const voteReviewHelpful = (reviewId) =>
  (USE_MOCK_DATA ? mockResolve({ ok: true, review_id: reviewId, voted: true }) : req(`/learning-paths/reviews/${reviewId}/helpful`, { method: 'POST', body: JSON.stringify({}) }));
export const unvoteReviewHelpful = (reviewId) =>
  (USE_MOCK_DATA ? mockResolve({ ok: true, review_id: reviewId, voted: false }) : req(`/learning-paths/reviews/${reviewId}/helpful`, { method: 'DELETE' }));
export const getLessonReviewStats = (pathId, lessonId) =>
  (USE_MOCK_DATA
    ? mockResolve({ total_reviews: 2, average_rating: 4.5, rating_distribution: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 } })
    : req(`/learning-paths/${pathId}/lessons/${lessonId}/reviews/stats`));

// Spaced repetition
export const getSpacedRepetitionQueue = () => req('/spaced-repetition/queue');
export const submitSpacedReview = (data) => req('/spaced-repetition/review', { method: 'POST', body: JSON.stringify(data) });
export const getSpacedRepetitionStats = () => req('/spaced-repetition/stats');
export const addToSpacedQueue = (data) => req('/spaced-repetition/add', { method: 'POST', body: JSON.stringify(data) });
export const getLessonSpacedReviewStatus = (pathId) => req(`/spaced-repetition/lesson-status/${pathId}`);
export const getLessonSpacedStatus = (pathId) => getLessonSpacedReviewStatus(pathId);
export const getForgettingCurve = (days = 30) => req(`/spaced-repetition/forgetting-curve?days=${days}`);
export const getSpacedForecast = (days = 7) => req(`/spaced-repetition/forecast?days=${days}`);
export const getDueLessons = () => req('/spaced-repetition/due-lessons');

// Gamification
export const getGamificationStreak = () => USE_MOCK_DATA
  ? mockResolve({ current_streak: 7, longest_streak: 14, last_activity: new Date().toISOString() })
  : req('/gamification/streak');
export const updateGamificationStreak = (data) => req('/gamification/streak/update', { method: 'POST', body: JSON.stringify(data) });
export const getGamificationBadges = () => USE_MOCK_DATA
  ? mockResolve([
    { badge_id: '1', name: 'First Interview', description: 'Complete your first interview', icon: 'star', earned: true },
    { badge_id: '2', name: 'Week Warrior', description: '7 day streak', icon: 'flame', earned: true },
    { badge_id: '3', name: 'Century', description: 'Complete 100 questions', icon: 'trophy', earned: false },
  ])
  : req('/gamification/badges');
export const getGamificationEarnedBadges = () => USE_MOCK_DATA
  ? mockResolve([
    { badge_id: 'badge-001', name: 'First Interview', description: 'Complete your first interview session', icon: 'star', earned: true, earned_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(), color: '#6366f1', criteria: 'Complete 1 interview' },
    { badge_id: 'badge-002', name: 'Week Warrior', description: 'Maintain a 7-day practice streak', icon: 'flame', earned: true, earned_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), color: '#f59e0b', criteria: '7 day streak' },
    { badge_id: 'badge-003', name: 'Century Club', description: 'Complete 100 practice questions', icon: 'trophy', earned: true, earned_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), color: '#ffd700', criteria: 'Answer 100 questions' },
  ])
  : req('/gamification/badges/earned');
export const getGamificationCertificates = () => USE_MOCK_DATA
  ? mockResolve([
    {
      cert_id: 'cert-001-2024',
      path_name: 'Frontend Developer Fundamentals',
      path_category: 'Web Development',
      mastery_level: 'gold',
      score_achieved: 95,
      total_sessions: 12,
      completion_time_minutes: 480,
      issued_at: new Date().toISOString(),
      completion_percent: 100,
      user_name: 'Nguyen Tien Dat',
      user_email: 'user@example.com',
    },
    {
      cert_id: 'cert-002-2024',
      path_name: 'System Design Mastery',
      path_category: 'Architecture',
      mastery_level: 'silver',
      score_achieved: 82,
      total_sessions: 8,
      completion_time_minutes: 360,
      issued_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      completion_percent: 100,
      user_name: 'Nguyen Tien Dat',
      user_email: 'user@example.com',
    },
    {
      cert_id: 'cert-003-2024',
      path_name: 'Behavioral Interview Pro',
      path_category: 'Soft Skills',
      mastery_level: 'bronze',
      score_achieved: 78,
      total_sessions: 5,
      completion_time_minutes: 210,
      issued_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
      completion_percent: 100,
      user_name: 'Nguyen Tien Dat',
      user_email: 'user@example.com',
    },
  ])
  : req('/gamification/certificates');
export const getCertificateByPath = (pathId) => req(`/gamification/certificates/by-path/${pathId}`);
export const downloadCertificate = (certId) => USE_MOCK_DATA
  ? mockResolve({ url: `/mock-certificates/${certId}.pdf` })
  : fetch(`${BASE}/gamification/certificates/${certId}/download`, { headers: { Authorization: `Bearer ${getToken()}` } });
export const generateGamificationCertificate = (data) => USE_MOCK_DATA
  ? mockResolve({ cert_id: mockId(), name: 'New Certificate', ...data })
  : req('/gamification/certificates/generate', { method: 'POST', body: JSON.stringify(data) });
export const getGamificationXP = () => USE_MOCK_DATA
  ? mockResolve({ xp: 1250, level: 5, next_level_xp: 1500 })
  : req('/gamification/xp');
export const getGamificationLeaderboard = (limit = 10) => USE_MOCK_DATA
  ? mockResolve([
    { user_id: '1', full_name: 'Alice', xp: 5000, rank: 1 },
    { user_id: '2', full_name: 'Bob', xp: 4500, rank: 2 },
    { user_id: '3', full_name: 'Charlie', xp: 4000, rank: 3 },
  ])
  : req(`/gamification/leaderboard?limit=${limit}`);
export const getGamificationDailyRecommendation = () => req('/gamification/daily-recommendation');
export const getGamificationStats = () => USE_MOCK_DATA
  ? mockResolve({ total_xp: 1250, level: 5, current_streak: 7, longest_streak: 14, total_certificates: 2, total_badges: 5 })
  : req('/gamification/stats');

// Reflection journal
export const saveReflectionJournal = (data) => req('/spaced-repetition/reflection', { method: 'POST', body: JSON.stringify(data) });
export const getReflectionJournals = (limit = 20) => req(`/spaced-repetition/reflection?limit=${limit}`);

// User preferences
export const getUserPreferences = () => req('/preferences/me');
export const updateUserPreferences = (data) => req('/preferences/me', { method: 'PUT', body: JSON.stringify(data) });

// AI Coach - Learning Path
export const askLearningPathCoach = (pathId, data) => {
  if (USE_MOCK_DATA) {
    return mockResolve({ answer: 'This learning path has focused lessons and practice checkpoints for your interview goal.' });
  }
  return req(`/learning-paths/${pathId}/ai-coach`, { method: 'POST', body: JSON.stringify(data), timeoutMs: 60000 });
};

export const analyzeLearningPathFit = (pathId, data = {}) => {
  if (USE_MOCK_DATA) {
    return mockResolve({
      verdict: 'Good fit',
      summary: 'This course matches your current interview preparation goals.',
      score: 78,
      steps: [
        { title: 'Profile', detail: 'Your target role and current learning goals were checked.', verdict: 'positive' },
        { title: 'Course scope', detail: 'The lessons cover the main interview skills for this path.', verdict: 'positive' },
      ],
    });
  }
  return req(`/learning-paths/${pathId}/fit-analysis`, { method: 'POST', body: JSON.stringify(data), timeoutMs: 70000 });
};
