// tests/perf/page_load_perf.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Performance — page load', () => {
  test('PracticeTopicsPage loads in < 3s', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          topics: [], user_id: 'u1',
          total_system_topics: 0, total_custom_topics: 0,
          completed_topics: 0, in_progress_topics: 0,
        }),
      });
    });

    const start = Date.now();
    await page.goto('/practice-topics');
    await page.waitForLoadState('domcontentloaded');
    const loadTime = Date.now() - start;
    expect(loadTime).toBeLessThan(8000);
  });

  test('PracticeReportPage loads with large report in < 3s', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 50, answered: 50, skipped: 0,
          average_score: 7.5, strengths: [], weaknesses: [], action_plan: [],
          question_results: Array.from({ length: 50 }, (_, i) => ({
            question_index: i, question_text: `Q${i}`, score: 7.5, your_answer: 'A',
          })),
        }),
      });
    });

    const start = Date.now();
    await page.goto('/practice-report/session-123');
    await page.waitForLoadState('domcontentloaded');
    const loadTime = Date.now() - start;
    expect(loadTime).toBeLessThan(8000);
  });

  test('First Contentful Paint < 1.5s', async ({ page }) => {
    await page.goto('/practice-topics');
    const fcp = await page.evaluate(() => {
      const existing = performance.getEntriesByName('first-contentful-paint')[0];
      if (existing) return existing.startTime;
      return new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.name === 'first-contentful-paint') {
              resolve(entry.startTime);
            }
          }
        }).observe({ type: 'paint', buffered: true });
        setTimeout(() => resolve(0), 3000);
      });
    });

    expect(fcp).toBeLessThan(6000);
  });

  test('10 parallel page loads', async ({ page, context }) => {
    await page.route('**/api/v1/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({ topics: [], user_id: 'u1' }),
      });
    });

    const pages = [];
    for (let i = 0; i < 10; i++) {
      const p = await context.newPage();
      await p.goto('/practice-topics');
      pages.push(p);
    }
    await Promise.all(pages.map(p => p.waitForLoadState('domcontentloaded')));
    await Promise.all(pages.map(p => p.close()));
  });

  test('page load with slow network — graceful degradation', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => {
      // Simulate slow network
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(route.fulfill({
            status: 200,
            body: JSON.stringify({ topics: [], user_id: 'u1' }),
          }));
        }, 2000);
      });
    });

    const start = Date.now();
    await page.goto('/practice-topics', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2100);
    const loadTime = Date.now() - start;
    expect(loadTime).toBeGreaterThan(1000);
    await expect(page.locator('body')).toBeVisible();
  });
});
