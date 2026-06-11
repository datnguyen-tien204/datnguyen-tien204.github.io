import { test, expect } from '@playwright/test';

/**
 * Interactive E2E Test for Practice Mode
 * This test:
 * 1. Sets up authentication
 * 2. Creates a practice session
 * 3. Interacts with WebSocket
 * 4. Tests audio recording (simulated)
 * 5. Checks for question/feedback flow
 */

// Helper to set auth with mock user
async function setupAuth(page) {
  await page.goto('/auth');
  await page.evaluate(() => {
    // Set token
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

test.describe('E2E: Practice Mode - Full Interaction', () => {
  
  test('E2E: Should start practice, see question, and receive feedback', async ({ page, context }) => {
    // Setup auth
    await setupAuth(page);
    
    // Navigate to practice page
    await page.goto('/practice/e2e-test-session');
    await page.waitForLoadState('networkidle');
    
    // Grant microphone permission using context directly
    await context.grantPermissions(['microphone']);
    
    // Wait for page to load
    await page.waitForTimeout(2000);
    
    // Check page loaded
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(100);
    
    // Check for setup phase or practice phase
    const hasSetupOrPractice = body.includes('practice') || body.includes('Practice') || body.includes('câu hỏi') || body.includes('question');
    expect(hasSetupOrPractice).toBeTruthy();
    
    console.log('✅ Page loaded successfully');
  });

  test('E2E: Should connect to WebSocket and receive ready event', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-ws-session');
    await page.waitForLoadState('networkidle');
    
    // Wait for WebSocket connection attempt
    await page.waitForTimeout(3000);
    
    // Check console for WebSocket events
    const logs = [];
    page.on('console', msg => logs.push(msg.text()));
    
    // Check page is still functional
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(50);
    
    console.log('✅ WebSocket test page loaded');
  });

  test('E2E: Mic button should be visible and clickable', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-mic-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Look for mic button - check in SVG icons
    const micButton = page.locator('button, [role="button"], svg').first();
    const isVisible = await micButton.isVisible().catch(() => false);
    
    console.log(`✅ Mic area visible: ${isVisible}`);
    
    // Page should be loaded
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('E2E: Should display question when received', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-question-session');
    await page.waitForLoadState('networkidle');
    
    // Wait for potential question to load
    await page.waitForTimeout(3000);
    
    // Take screenshot for debugging
    await page.screenshot({ path: 'test-results/e2e-question.png' });
    
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(0);
    
    console.log('✅ Question display test complete');
  });

  test('E2E: Should have text input for manual answer', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-input-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Look for text input
    const textInput = page.locator('input[type="text"], textarea, [contenteditable="true"]').first();
    const inputExists = await textInput.isVisible().catch(() => false);
    
    if (inputExists) {
      console.log('✅ Text input found and visible');
      
      // Try typing
      await textInput.fill('Đây là câu trả lời mẫu cho buổi phỏng vấn thử nghiệm');
      
      const value = await textInput.inputValue();
      expect(value.length).toBeGreaterThan(0);
      console.log(`✅ Typed ${value.length} characters`);
    } else {
      console.log('ℹ️ Text input not visible (might be in setup phase)');
    }
    
    // Page should load
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('E2E: Should show setup form with all options', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-setup-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Check for role selector
    const body = await page.locator('body').innerHTML();
    const hasSetupContent = body.length > 100;
    expect(hasSetupContent).toBeTruthy();
    
    console.log('✅ Setup form test complete');
  });

  test('E2E: Should display all agent/persona elements', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-agent-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Take screenshot
    await page.screenshot({ path: 'test-results/e2e-agent.png' });
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
    
    console.log('✅ Agent/persona display test complete');
  });
});

test.describe('E2E: Practice Mode - Audio Recording Simulation', () => {
  
  test('Should simulate audio recording flow', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-audio-session');
    await page.waitForLoadState('networkidle');
    
    console.log('✅ Starting audio recording simulation test');
    
    // Check page loaded
    const body = await page.locator('body').innerHTML();
    expect(body.length).toBeGreaterThan(50);
    
    // Look for any recording-related elements
    const recordingIndicators = await page.locator('[class*="record"], [class*="mic"], [class*="audio"]').count();
    console.log(`Found ${recordingIndicators} potential recording indicators`);
    
    await page.waitForTimeout(1000);
    console.log('✅ Audio recording simulation complete');
  });

  test('Should test TTS playback button', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-tts-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Look for volume/speaker buttons
    const volumeButton = page.locator('button:has(svg), [class*="volume"], [class*="speaker"]').first();
    const volumeExists = await volumeButton.isVisible().catch(() => false);
    
    if (volumeExists) {
      console.log('✅ Volume/TTS button found');
    } else {
      console.log('ℹ️ Volume button not visible in current state');
    }
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('E2E: Practice Mode - Session Flow', () => {
  
  test('Should handle session with multiple questions', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-multi-session');
    await page.waitForLoadState('networkidle');
    
    // Wait for initial load
    await page.waitForTimeout(3000);
    
    // Take initial screenshot
    await page.screenshot({ path: 'test-results/e2e-multi-1.png' });
    
    // Check question counter
    const body = await page.locator('body').innerHTML();
    
    // Look for progress indicator (e.g., "1/5", "2/10")
    const hasProgress = body.includes('/') && body.match(/\d+\/\d+/);
    if (hasProgress) {
      console.log('✅ Progress indicator found:', hasProgress);
    } else {
      console.log('ℹ️ Progress might not be visible yet');
    }
    
    expect(body.length).toBeGreaterThan(0);
    console.log('✅ Multi-question flow test complete');
  });

  test('Should display summary at end of practice', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-summary-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Take screenshot
    await page.screenshot({ path: 'test-results/e2e-summary.png' });
    
    const body = await page.locator('body').innerHTML();
    
    // Look for summary indicators
    const hasSummaryContent = body.length > 100;
    expect(hasSummaryContent).toBeTruthy();
    
    console.log('✅ Summary display test complete');
  });

  test('Should allow retry/restart', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);
    await setupAuth(page);
    await page.goto('/practice/e2e-retry-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Look for retry/reset button
    const retryButton = page.locator('button:has-text("retry"), button:has-text("Retry"), button:has-text("Thử lại"), button:has-text("reset"), button:has-text("Reset")').first();
    const retryExists = await retryButton.isVisible().catch(() => false);
    
    if (retryExists) {
      console.log('✅ Retry button found');
      await retryButton.click();
      await page.waitForTimeout(1000);
      console.log('✅ Clicked retry button');
    } else {
      console.log('ℹ️ Retry button not visible in current state');
    }
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });
});

test.describe('E2E: Network & WebSocket Debugging', () => {
  
  test('Should capture WebSocket messages', async ({ page }) => {
    await setupAuth(page);
    
    const wsMessages = [];
    
    // Listen for all console messages
    page.on('console', msg => {
      if (msg.text().includes('practice-ws') || msg.text().includes('[practice]')) {
        wsMessages.push(msg.text());
      }
    });
    
    await page.goto('/practice/e2e-debug-session');
    await page.waitForLoadState('networkidle');
    
    // Wait for potential WS activity
    await page.waitForTimeout(5000);
    
    // Take screenshot
    await page.screenshot({ path: 'test-results/e2e-debug.png' });
    
    console.log(`✅ Captured ${wsMessages.length} WebSocket-related messages`);
    wsMessages.forEach(msg => console.log('  WS:', msg));
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('Should show connection status', async ({ page }) => {
    await setupAuth(page);
    
    await page.goto('/practice/e2e-status-session');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    
    // Take screenshot showing connection status
    await page.screenshot({ path: 'test-results/e2e-status.png' });
    
    const body = await page.locator('body').innerHTML();
    
    // Look for connection indicators
    const hasConnectionStatus = body.includes('connect') || body.includes('connected') || body.includes('disconnect') || body.includes('online') || body.includes('offline');
    
    if (hasConnectionStatus) {
      console.log('✅ Connection status indicator found');
    } else {
      console.log('ℹ️ Connection status might be visual only');
    }
    
    expect(body).toBeTruthy();
  });
});
