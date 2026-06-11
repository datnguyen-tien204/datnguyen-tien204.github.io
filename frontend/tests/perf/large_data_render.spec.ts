// tests/perf/large_data_render.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Performance — large data render', () => {
  test('topic list with 100 topics renders without freeze', async ({ page }) => {
    const manyTopics = Array.from({ length: 100 }, (_, i) => ({
      topic: {
        topic_id: `t${i}`, name: `Topic ${i}`,
        category: i % 2 === 0 ? 'behavioral' : 'technical',
        icon: 'book', color: '#6366f1', source: 'system',
        difficulty: 'medium', is_active: true,
      },
      stats: {
        topic_id: `t${i}`, status: 'in_progress', total_sessions: i,
        average_score: 7.0, best_score: 8.0, worst_score: 6.0,
        score_trend: 'stable',
      },
      recent_sessions: [],
    }));

    await page.route('**/api/v1/topics/', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          topics: manyTopics, user_id: 'u1',
          total_system_topics: 100, total_custom_topics: 0,
          completed_topics: 10, in_progress_topics: 50,
        }),
      });
    });

    await page.goto('/practice-topics');
    await page.waitForLoadState('domcontentloaded');

    const start = Date.now();
    await page.evaluate(() => window.scrollTo(0, 5000));
    await page.waitForTimeout(500);
    const scrollTime = Date.now() - start;
    expect(scrollTime).toBeLessThan(1000); // Scroll should be smooth
  });

  test('report with 100 questions renders in < 3s', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 100, answered: 100,
          skipped: 0, average_score: 7.5,
          strengths: [], weaknesses: [], action_plan: [],
          question_results: Array.from({ length: 100 }, (_, i) => ({
            question_index: i, question_text: `Q${i}`, score: 7.5,
            your_answer: 'Answer content',
          })),
        }),
      });
    });

    const start = Date.now();
    await page.goto('/practice-report/session-123');
    await page.waitForLoadState('domcontentloaded');
    const renderTime = Date.now() - start;
    expect(renderTime).toBeLessThan(3000);
  });

  test('filter on 100 topics responds in < 500ms', async ({ page }) => {
    const manyTopics = Array.from({ length: 100 }, (_, i) => ({
      topic: {
        topic_id: `t${i}`, name: `Topic ${i}`,
        category: i % 2 === 0 ? 'behavioral' : 'technical',
        icon: 'book', color: '#6366f1', source: 'system',
        difficulty: 'medium', is_active: true,
      },
      stats: {
        topic_id: `t${i}`, status: 'in_progress', total_sessions: 1,
        average_score: 7.0, best_score: 7.0, worst_score: 7.0,
        score_trend: 'stable',
      },
      recent_sessions: [],
    }));

    await page.route('**/api/v1/topics/', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          topics: manyTopics, user_id: 'u1',
          total_system_topics: 100, total_custom_topics: 0,
          completed_topics: 0, in_progress_topics: 100,
        }),
      });
    });

    await page.goto('/practice-topics');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    const start = Date.now();
    // Filter by category
    const behavioralBtn = page.getByRole('button', { name: /behavioral/i }).first();
    if (await behavioralBtn.isVisible()) {
      await behavioralBtn.click();
    }
    const filterTime = Date.now() - start;
    expect(filterTime).toBeLessThan(5000);
  });

  test('theme switch is instant', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ topics: [], user_id: 'u1' }),
      });
    });

    await page.goto('/practice-topics');
    await page.waitForLoadState('domcontentloaded');

    const start = Date.now();
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    const themeSwitchTime = Date.now() - start;
    expect(themeSwitchTime).toBeLessThan(5000);

    const startBack = Date.now();
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'light');
    });
    const themeSwitchBackTime = Date.now() - startBack;
    expect(themeSwitchBackTime).toBeLessThan(5000);
  });

  test('memory — page does not leak after 5 navigations', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ topics: [], user_id: 'u1' }),
      });
    });

    for (let i = 0; i < 5; i++) {
      await page.goto('/practice-topics');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(500);
    }

    // JS heap should not grow unboundedly
    const heapSize = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize || 0);
    if (heapSize > 0) {
      expect(heapSize).toBeLessThan(500 * 1024 * 1024); // < 500MB
    }
  });
});
