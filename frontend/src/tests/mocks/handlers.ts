// src/tests/mocks/handlers.ts
// MSW request handlers for API mocking

export const mockTopics = [
  {
    topic_id: 'topic-behavioral',
    name: 'Behavioral',
    description: 'STAR method questions',
    category: 'behavioral',
    icon: 'users',
    color: '#6366f1',
    source: 'system',
    difficulty: 'medium',
    target_role: null,
    target_industry: null,
    search_keywords: ['STAR', 'behavioral interview'],
    rag_context: null,
    rag_doc_ids: [],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    topic_id: 'topic-technical',
    name: 'Technical',
    description: 'Deep dive kỹ thuật',
    category: 'technical',
    icon: 'code',
    color: '#ec4899',
    source: 'system',
    difficulty: 'medium',
    search_keywords: ['technical interview'],
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

export const mockUser = {
  user_id: 'test-user-123',
  email: 'test@example.com',
  full_name: 'Test User',
  target_role: 'Software Engineer',
  target_industry: 'Technology',
  is_admin: false,
  cv_profile: {},
  cv_summary: '',
  cv_strengths: [],
  cv_growth_areas: [],
  cv_highlights: [],
};

export const mockSession = {
  session_id: 'session-123',
  candidate_name: 'Test User',
  target_role: 'Software Engineer',
  target_industry: 'Technology',
  mode: 'practice',
  status: 'active',
  current_phase: 'warmup',
  max_questions: 10,
  total_questions: 10,
  questions_asked_count: 0,
  created_at: new Date().toISOString(),
};

export const mockPracticeReport = {
  session_id: 'session-123',
  candidate_name: 'Test User',
  target_role: 'Software Engineer',
  target_industry: 'Technology',
  created_at: new Date().toISOString(),
  total_questions: 5,
  answered: 4,
  skipped: 1,
  average_score: 7.5,
  max_score: 9.0,
  min_score: 5.5,
  score_distribution: { excellent: 1, good: 2, fair: 1, poor: 1 },
  overall_feedback: 'Khá tốt, cần cải thiện phần số liệu.',
  strengths: ['Cấu trúc tốt', 'Ví dụ cụ thể'],
  weaknesses: ['Thiếu số liệu'],
  weakness_details: [],
  action_plan: ['Bổ sung metrics vào câu trả lời'],
  question_feedback: [],
  per_question_deep_dive: [],
  insufficient_data_reason: '',
  telemetry_metrics: {},
  question_results: [
    {
      question_index: 0,
      question_text: 'Kể về một dự án khó khăn',
      category: 'behavioral',
      your_answer: 'Tôi đã làm dự án X...',
      score: 8.0,
      strengths: ['Cấu trúc STAR rõ ràng'],
      gaps: ['Thiếu số liệu cụ thể'],
      improved_answer: 'Dự án Y: deadline rút ngắn 50%...',
      personalized_feedback: 'Tốt, hãy thêm số liệu.',
    },
    {
      question_index: 1,
      question_text: 'Xung đột với đồng nghiệp?',
      category: 'behavioral',
      your_answer: 'Tôi đã...',
      score: 6.0,
      skipped: false,
    },
  ],
  total_sessions_count: 2,
  is_first_session: false,
  score_improvement: 1.5,
  comparison_text: 'Tiến bộ rõ rệt!',
  recurring_weaknesses: [],
  improvement_roadmap: [
    { tier: 1, title: 'Khẩn cấp cải thiện', actions: ['Thực hành STAR'] },
    { tier: 2, title: 'Cần cải thiện', actions: ['Thêm số liệu'] },
  ],
};

export const mockOverview = {
  user_id: 'test-user-123',
  topics: mockTopics.map((t) => ({
    topic: t,
    stats: {
      topic_id: t.topic_id,
      topic_name: t.name,
      status: 'in_progress',
      total_sessions: 5,
      completed_sessions: 3,
      average_score: 7.2,
      best_score: 8.5,
      worst_score: 5.0,
      total_time_minutes: 45.5,
      last_practiced_at: new Date().toISOString(),
      score_trend: 'improving',
    },
    recent_sessions: [],
  })),
  total_system_topics: 6,
  total_custom_topics: 0,
  completed_topics: 1,
  in_progress_topics: 2,
};

// ── Fetch mock fallback (used without MSW) ─────────────────────────────────
export function createFetchMock() {
  return (input, init) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init?.method || 'GET').toUpperCase();
    if (url.includes('/api/v1/auth/me') && method === 'GET') {
      return Promise.resolve(new Response(JSON.stringify(mockUser), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));
    }
    if (url.includes('/api/v1/topics/') && !url.includes('/topics/')) {
      if (method === 'GET') {
        return Promise.resolve(new Response(JSON.stringify(mockOverview), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      if (method === 'POST') {
        return Promise.resolve(new Response(JSON.stringify({ topic_id: 'new-topic', name: 'New' }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
    }
    if (url.match(/\/api\/v1\/topics\/[^/]+\/start/) && method === 'POST') {
      return Promise.resolve(new Response(JSON.stringify(mockSession), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));
    }
    if (url.match(/\/api\/v1\/practice\/report\//)) {
      return Promise.resolve(new Response(JSON.stringify(mockPracticeReport), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }));
    }
    return Promise.resolve(new Response(JSON.stringify({ detail: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    }));
  };
}
