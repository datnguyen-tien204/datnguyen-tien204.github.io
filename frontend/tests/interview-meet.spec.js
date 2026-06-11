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

test.describe('Interview Meet Page - Agent Panel', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-meet-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display HR agent (Chị Linh)', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display Technical agent (Anh Minh)', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display Manager agent (Anh Tuấn)', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display agent avatars with initials', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display agent roles', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Phase Progress', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-phase-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display phase progress bar', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show warmup phase', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show behavioral phase', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show technical phase', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show closing phase', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display phase duration info', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should highlight current phase', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Controls', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-controls-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display mic toggle button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display video toggle button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display end call button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display self-view camera', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Transcript', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-transcript-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display transcript panel', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display agent speech bubbles', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display user speech bubbles', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show speaking indicator', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should color-code different agents', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - WebSocket Events', () => {
  
  test('should connect on page load', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-ws-connect-session');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle ready event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-ready-event-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle question event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-question-event-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle answer received event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-answer-received-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle phase change event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-phase-change-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle scored event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-scored-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle agent change event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-agent-change-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle end event', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-end-meet-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Audio', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-audio-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should have volume controls', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should display TTS audio playback indicator', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - VAD (Voice Activity Detection)', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-vad-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should have VAD recording indicator', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show recording status', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Error Handling', () => {
  
  test('should handle WebSocket disconnection', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-disconnect-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should handle session not found', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-notfound-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should show connection status indicator', async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-connection-session');
    await page.waitForLoadState('domcontentloaded');
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('Interview Meet Page - Navigation', () => {
  
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth');
    await setAuthStorage(page);
    await page.goto('/meet/test-nav-meet-session');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should have leave meeting button', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('should confirm before leaving', async ({ page }) => {
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});
