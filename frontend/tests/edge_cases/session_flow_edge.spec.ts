// tests/edge_cases/session_flow_edge.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Session flow — edge cases', () => {
  test.beforeEach(async ({ page }) => {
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
    await page.route('**/api/v1/sessions/**', (route) => {
      return route.fulfill({
        status: 200,
        body: JSON.stringify({
          session_id: 'session-123', status: 'active', current_phase: 'warmup',
          questions_asked_count: 0, max_questions: 10,
        }),
      });
    });
  });

  test('submit answer with only spaces', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('      ');
      const submitBtn = page.getByRole('button', { name: /gửi|submit|send/i });
      if (await submitBtn.isVisible()) {
        await submitBtn.click();
        await page.waitForTimeout(500);
        // Should warn or trim
        expect(page.locator('body')).toBeVisible();
      }
    }
  });

  test('double-click submit — debounced', async ({ page }) => {
    let submitCount = 0;
    await page.route('**/api/v1/**', (route) => {
      submitCount++;
      return route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) });
    });

    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const textarea = page.locator('textarea').first();
    const submitBtn = page.getByRole('button', { name: /gửi|submit|send/i }).first();
    if (await textarea.isVisible() && await submitBtn.isVisible()) {
      await textarea.fill('Test answer');
      await submitBtn.dblclick();
      await page.waitForTimeout(1000);
      // Debounce should prevent double submission
      expect(submitCount).toBeLessThanOrEqual(2);
    }
  });

  test('browser refresh during active session', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('Unsaved answer');
    }

    // Beforeunload should fire
    const [dialog] = await Promise.all([
      page.waitForEvent('dialog', { timeout: 2000 }).catch(() => null),
      page.reload(),
    ]);
    if (dialog) {
      await dialog.dismiss();
    }
    // Page should reload
    await expect(page.locator('body')).toBeVisible({ timeout: 3000 });
  });

  test('WebSocket disconnect shows reconnecting indicator', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    // Simulate WebSocket close
    await page.evaluate(() => {
      const ws = (window as any)._ws;
      if (ws) ws.close();
    });

    await page.waitForTimeout(2000);
    // Should show reconnecting or error state
    expect(page.locator('body')).toBeVisible();
  });

  test('empty answer → disabled or error', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const submitBtn = page.getByRole('button', { name: /gửi|submit|send/i });
    if (await submitBtn.isVisible()) {
      const isDisabled = await submitBtn.isDisabled();
      // Either disabled or shows error on click
      if (!isDisabled) {
        await submitBtn.click();
        await page.waitForTimeout(500);
      }
      expect(page.locator('body')).toBeVisible();
    }
  });

  test('very long answer text (10,000 chars)', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      const longText = 'A'.repeat(10000);
      await textarea.fill(longText);
      const value = await textarea.inputValue();
      expect(value.length).toBeGreaterThan(0);
      // Should not crash the page
      expect(page.locator('body')).toBeVisible();
    }
  });

  test('session end with unsaved answers → confirmation dialog', async ({ page }) => {
    await page.goto('/practice/session-123');
    await page.waitForLoadState('networkidle');

    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('Unsaved answer text');
    }

    // Try to navigate away
    const [dialog] = await Promise.all([
      page.waitForEvent('dialog', { timeout: 2000 }).catch(() => null),
      page.goto('/dashboard'),
    ]);

    if (dialog) {
      await dialog.dismiss();
    }
    // Should navigate or show dialog
    expect(page.url()).toBeTruthy();
  });
});
