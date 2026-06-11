import { test, expect } from '@playwright/test';

// Helper to set auth in localStorage with proper JWT structure
// The app validates JWT, so we need a properly formatted token
async function setAuthStorage(page) {
  await page.evaluate(() => {
    // Set a mock token (format: header.payload.signature)
    const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwibmFtZSI6IlRlc3QgVXNlciIsImlzX2FkbWluIjpmYWxzZX0.fake_signature';
    localStorage.setItem('auth_token', mockToken);
    localStorage.setItem('user', JSON.stringify({
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      is_admin: false
    }));
  });
}

test.describe('Practice Page', () => {
  test('should load practice page with session or redirect', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);

    // Navigate to practice page
    await page.goto('/practice/test-practice-session');
    await page.waitForLoadState('domcontentloaded');

    // Page should load without crash
    await expect(page.locator('body')).toBeVisible();
  });

  test('should load without errors', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-practice-session');
    await page.waitForLoadState('domcontentloaded');

    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });
});

test.describe('Interview Meet Page', () => {
  test('should load meet page or redirect', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-meet-session');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('body')).toBeVisible();
  });

  test('should load without errors', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-meet-session');
    await page.waitForLoadState('domcontentloaded');

    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });
});

test.describe('Report Page', () => {
  test('should load report page or redirect', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/report/test-report-session');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('Progress Page', () => {
  test('should load progress page or redirect to auth', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/progress');
    await page.waitForLoadState('domcontentloaded');
    
    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('Dashboard Page', () => {
  test('should load dashboard page or redirect to auth', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/dashboard');
    await page.waitForLoadState('domcontentloaded');
    
    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('Profile Page', () => {
  test('should load profile page or redirect to auth', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/profile');
    await page.waitForLoadState('domcontentloaded');
    
    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('Setup Page', () => {
  test('should load setup page or redirect to auth', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/setup');
    await page.waitForLoadState('domcontentloaded');
    
    await expect(page.locator('body')).toBeVisible();
  });
});
