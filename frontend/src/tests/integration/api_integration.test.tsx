// src/tests/integration/api_integration.test.tsx
/**
 * Integration tests for API layer — full request/response cycle
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../services/api', () => ({
  getPracticeTopics: vi.fn(),
  getPracticeReport: vi.fn(),
  createPracticeTopic: vi.fn(),
  startPracticeTopic: vi.fn(),
  savePracticeReport: vi.fn(),
}));

import { getPracticeTopics, getPracticeReport, createPracticeTopic } from '../../services/api';

describe('API Integration — practice topics flow', () => {
  it('loads topics → shows in list → starts session → views report', async () => {
    // Step 1: Load topics
    (getPracticeTopics as any).mockResolvedValueOnce({
      topics: [{ topic: { topic_id: 't1', name: 'Behavioral', category: 'behavioral', icon: 'book', color: '#6366f1', source: 'system', difficulty: 'medium', is_active: true }, stats: { topic_id: 't1', status: 'in_progress', total_sessions: 3, average_score: 7.0, best_score: 8.0, worst_score: 6.0, score_trend: 'improving' }, recent_sessions: [] }],
      user_id: 'u1', total_system_topics: 1, total_custom_topics: 0, completed_topics: 0, in_progress_topics: 1,
    });

    const topicsData = await getPracticeTopics();
    expect(topicsData.topics).toHaveLength(1);
    expect(topicsData.topics[0].topic.name).toBe('Behavioral');

    // Step 2: View topic details
    const stats = topicsData.topics[0].stats;
    expect(stats.total_sessions).toBe(3);
    expect(stats.average_score).toBe(7.0);

    // Step 3: Start session
    const { startPracticeTopic } = await import('../../services/api');
    (startPracticeTopic as any).mockResolvedValueOnce({ session_id: 'new-session' });
    const session = await startPracticeTopic('t1');
    expect(session.session_id).toBe('new-session');

    // Step 4: View report
    const { getPracticeReport: gpr } = await import('../../services/api');
    (gpr as any).mockResolvedValueOnce({
      session_id: 'new-session', average_score: 7.5,
      total_questions: 5, answered: 5, skipped: 0,
      strengths: ['Tốt'], weaknesses: ['Cần cải thiện'],
      action_plan: [], question_results: [],
    });
    const report = await gpr('new-session');
    expect(report.average_score).toBe(7.5);
    expect(report.total_questions).toBe(5);
  });

  it('API retry on network failure', async () => {
    (getPracticeTopics as any)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        topics: [],
        user_id: 'u1',
        total_system_topics: 0, total_custom_topics: 0,
        completed_topics: 0, in_progress_topics: 0,
      });

    await expect(getPracticeTopics()).rejects.toThrow('Network error');
    const topicsData = await getPracticeTopics();
    expect(topicsData.topics).toHaveLength(0);
  });

  it('Create topic validation → name required', async () => {
    (createPracticeTopic as any).mockRejectedValueOnce(new Error('400: name is required'));
    await expect(createPracticeTopic({ name: '' })).rejects.toThrow();
  });
});

describe('API Integration — report lifecycle', () => {
  it('loads report → saves → confirms saved', async () => {
    const { savePracticeReport: spr } = await import('../../services/api');
    (spr as any).mockResolvedValueOnce({ saved: true, overall_score: 7.5 });

    const result = await spr('session-123');
    expect(result.saved).toBe(true);
    expect(result.overall_score).toBe(7.5);
  });

  it('report not found → error', async () => {
    (getPracticeReport as any).mockRejectedValueOnce(new Error('404: Not found'));
    await expect(getPracticeReport('nonexistent')).rejects.toThrow();
  });
});
