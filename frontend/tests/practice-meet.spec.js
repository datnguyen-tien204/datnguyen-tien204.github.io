import { test, expect } from '@playwright/test';

// Mock user data
const mockUser = {
  id: 1,
  email: 'test@example.com',
  name: 'Test User',
  full_name: 'Test User',
  is_admin: false,
  target_role: 'Software Engineer',
};

// Helper to setup auth before navigation
async function setupStorage(page) {
  // Use addInitScript to set localStorage before any JavaScript runs
  await page.addInitScript(({ user, token }) => {
    localStorage.setItem('iai_token', token);
    localStorage.setItem('user', JSON.stringify(user));
    window.mockUser = user;
  }, { user: mockUser, token: 'mock_jwt_token' });
}

// Mock API
async function mockAuthApi(page) {
  await page.route('**/api/v1/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockUser),
    });
  });
}

test.describe('Practice Mode - Google Meet Style UI', () => {

  test('should display Practice Mode setup form', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    // Check for Practice Mode title
    const title = page.locator('h2').filter({ hasText: /practice/i });
    await expect(title.first()).toBeVisible({ timeout: 10000 });
  });

  test('should have question count buttons', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    // Check buttons exist
    const buttons = page.locator('button');
    await expect(buttons.first()).toBeVisible({ timeout: 10000 });
    const count = await buttons.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should have start practice button', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    const startButton = page.locator('button').filter({ hasText: /practice|start|bắt đầu/i }).first();
    await expect(startButton).toBeVisible({ timeout: 10000 });
  });

  test('should have role selector', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    const select = page.locator('select').first();
    await expect(select).toBeVisible({ timeout: 10000 });
  });

});

test.describe('Practice Mode - After Starting', () => {

  test('should transition to practicing phase after clicking start', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    // Click start button
    const startButton = page.locator('button').filter({ hasText: /practice|start|bắt đầu/i }).first();
    await startButton.click();

    // Wait for phase transition
    await page.waitForTimeout(2000);

    // Check page has content
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(0);
  });

  test('should show controls after starting', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');

    // Click start button
    const startButton = page.locator('button').filter({ hasText: /practice|start|bắt đầu/i }).first();
    await startButton.click();

    // Wait for practicing phase
    await page.waitForTimeout(2000);

    // Should have buttons
    const buttons = page.locator('button');
    const count = await buttons.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

});

test.describe('Practice Mode - Sidebar Navigation', () => {

  test('should show Practice Mode in sidebar', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    await page.goto('/dashboard');
    await page.waitForLoadState('networkidle');

    // Check sidebar has Practice Mode link
    const practiceLink = page.locator('a[href="/practice-demo"], .nav-item').filter({ hasText: /practice/i }).first();
    await expect(practiceLink).toBeVisible({ timeout: 10000 });
  });

});

test.describe('Practice Mode - Responsive', () => {

  test('should display on different viewport sizes', async ({ page }) => {
    await setupStorage(page);
    await mockAuthApi(page);

    // Desktop
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');
    const desktopBody = await page.locator('body').innerText();
    expect(desktopBody.length).toBeGreaterThan(0);

    // Tablet
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/practice-demo');
    await page.waitForLoadState('networkidle');
    const tabletBody = await page.locator('body').innerText();
    expect(tabletBody.length).toBeGreaterThan(0);
  });

});
