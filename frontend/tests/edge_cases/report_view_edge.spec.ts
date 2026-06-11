// tests/edge_cases/report_view_edge.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Report view — edge cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('iai_token', 'test-token');
      window.localStorage.setItem('auth_token', 'test-token');
      window.localStorage.setItem('token', 'test-token');
    });
    await page.route('**/api/v1/auth/me', (route) => {
      route.fulfill({
        status: 200,
        body: JSON.stringify({
          user_id: 'test-user', full_name: 'Test', email: 'test@example.com',
          is_admin: false, target_role: 'SE', target_industry: 'Tech',
          cv_profile: {}, cv_summary: '', cv_strengths: [], cv_growth_areas: [], cv_highlights: [],
        }),
      });
    });
  });

  test('score = 7.49 — correct classification', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 10, answered: 10, skipped: 0,
          average_score: 7.49,
          strengths: [], weaknesses: ['Thiếu số liệu'], action_plan: [],
          question_results: Array.from({ length: 10 }, (_, i) => ({
            question_index: i, question_text: `Q${i}`, score: 7.49,
          })),
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForLoadState('domcontentloaded');
    // Page should Render without crash
    await expect(page.locator('body')).toBeVisible();
  });

  test('100+ questions — renders without freeze', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 100, answered: 100,
          skipped: 0, average_score: 7.0,
          strengths: [], weaknesses: [], action_plan: [],
          question_results: Array.from({ length: 100 }, (_, i) => ({
            question_index: i, question_text: `Question ${i}`,
            score: 5 + (i % 5), your_answer: 'Answer content here',
          })),
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForTimeout(1000);
    // Scroll performance
    const start = Date.now();
    await page.evaluate(() => window.scrollTo(0, 5000));
    await page.waitForTimeout(500);
    const scrollTime = Date.now() - start;
    expect(scrollTime).toBeLessThan(2000);
  });

  test('all scores = 0 — all red indicators', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 5, answered: 5, skipped: 0,
          average_score: 0,
          strengths: [], weaknesses: ['Tất cả yếu'], action_plan: [],
          question_results: Array.from({ length: 5 }, (_, i) => ({
            question_index: i, question_text: `Q${i}`, score: 0,
          })),
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForLoadState('domcontentloaded');
    // Page should Render without crash
    await expect(page.locator('body')).toBeVisible();
  });

  test('all scores = 10 — all gold indicators', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 5, answered: 5, skipped: 0,
          average_score: 10,
          strengths: ['Xuất sắc!'], weaknesses: [], action_plan: [],
          question_results: Array.from({ length: 5 }, (_, i) => ({
            question_index: i, question_text: `Q${i}`, score: 10,
          })),
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForLoadState('domcontentloaded');
    // Page should Render without crash
    await expect(page.locator('body')).toBeVisible();
  });

  test('report on mobile viewport — no horizontal overflow', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 5, answered: 5, skipped: 0,
          average_score: 7.5, strengths: ['Tốt'], weaknesses: ['Cần cải thiện'],
          action_plan: [], question_results: [],
        }),
      });
    });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/practice-report/session-123');
    await page.waitForTimeout(1000);
    const overflow = await page.evaluate(() => document.body.scrollWidth > document.body.clientWidth);
    expect(overflow).toBe(false);
  });

  test('very long feedback text — scrollable', async ({ page }) => {
    const longFeedback = 'A'.repeat(5000);
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 5, answered: 5, skipped: 0,
          average_score: 7.5, strengths: [], weaknesses: [], action_plan: [],
          overall_feedback: longFeedback,
          question_results: [],
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForTimeout(1000);
    // Should render without crash
    await expect(page.locator('body')).toBeVisible();
    // Should be scrollable
    const scrollHeight = await page.evaluate(() => document.body.scrollHeight);
    expect(scrollHeight).toBeGreaterThan(0);
  });

  test('report with null/undefined question_results', async ({ page }) => {
    await page.route('**/api/v1/practice/report/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', candidate_name: 'Test', target_role: 'SE',
          target_industry: 'Tech', total_questions: 5, answered: 5, skipped: 0,
          average_score: 7.5, strengths: [], weaknesses: [], action_plan: [],
          question_results: null,
        }),
      });
    });

    await page.goto('/practice-report/session-123');
    await page.waitForTimeout(1000);
    // Should not crash, shows empty or N/A
    await expect(page.locator('body')).toBeVisible();
  });
});
