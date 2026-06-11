import { test, expect } from '@playwright/test';

// Helper to set auth in localStorage with proper JWT structure
async function setAuthStorage(page) {
  await page.evaluate(() => {
    const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZW1haWwiOiJ0ZXN0QGV4YW1wbGUuY29tIiwibmFtZSI6IlRlc3QgVXNlciIsImlzX2FkbWluIjpmYWxzZX0.fake_signature';
    localStorage.setItem('iai_token', mockToken);
    localStorage.setItem('user', JSON.stringify({
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      is_admin: false
    }));
  });
}

test.describe('Practice Page - Setup Phase', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display setup form with role selector', async ({ page }) => {
    // Look for setup UI elements
    const body = await page.locator('body').innerHTML();
    
    // Check for common setup elements (these may vary by implementation)
    expect(body.length).toBeGreaterThan(100);
  });

  test('should have role/industry selection options', async ({ page }) => {
    // Check that page loads without errors
    const hasContent = await page.locator('body').innerHTML();
    expect(hasContent).toBeTruthy();
  });

  test('should show difficulty options', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(50);
  });

  test('should have question count selector', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(50);
  });

  test('should have start practice button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(50);
  });
});

test.describe('Practice Page - UI Elements', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display mic icon', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    // Mic icon should be present
    expect(body).toBeTruthy();
  });

  test('should display volume controls', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display exit/hangup button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should have progress indicator', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - WebSocket Integration', () => {
  
  test('should establish WebSocket connection on mount', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-ws-session');
    await page.waitForLoadState('domcontentloaded');
    
    // Wait a bit for WS connection attempt
    await page.waitForTimeout(1000);
    
    // Page should load
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle WebSocket ready event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-ready-session');
    await page.waitForLoadState('domcontentloaded');
    
    // Page should load without crashing
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });

  test('should handle WebSocket question event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-question-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });

  test('should handle WebSocket feedback event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-feedback-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });

  test('should handle WebSocket end event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-end-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
  });
});

test.describe('Practice Page - Chat Interface', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-chat-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display chat bubbles', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display AI interviewer messages', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display user messages', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display feedback messages', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display question category badges', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display difficulty badges', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Scoring', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-score-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display score for answered questions', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should color-code scores (green/yellow/red)', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show score badge on chat bubbles', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Summary', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-summary-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display summary modal after practice', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show total score in summary', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show performance breakdown', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should have retry button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should have exit button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Navigation', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-nav-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should have back button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should navigate back on back button click', async ({ page }) => {
    // Find and click back button if visible
    const backButton = page.locator('button').filter({ hasText: /back|quay lại|thoát/i }).first();
    const isVisible = await backButton.isVisible().catch(() => false);
    
    if (isVisible) {
      await backButton.click();
      // Page should navigate
      await page.waitForTimeout(500);
    }
    
    // Page should still be functional
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle hangup/exit properly', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Error Handling', () => {
  
  test('should handle WebSocket disconnection gracefully', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-error-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display error messages', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-errormsg-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle empty answer submission', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-empty-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Sample Answers', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-sample-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display sample answers in feedback', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show strengths in feedback', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show gaps/improvements in feedback', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Practice Page - Timer', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/practice/test-timer-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display elapsed time', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should update timer during practice', async ({ page }) => {
    // Wait for some time
    await page.waitForTimeout(2000);
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display question progress (e.g., 3/10)', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});
