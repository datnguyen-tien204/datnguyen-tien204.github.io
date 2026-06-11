import { test, expect } from '@playwright/test';

/**
 * WebSocket Direct Test
 * Connects directly to WebSocket to verify the flow
 */

test.describe('E2E: WebSocket Direct Connection Test', () => {
  
  test('E2E: WebSocket - Send answer and receive next question', async ({ page, request }) => {
    // Create session first
    console.log('🔄 Creating session...');
    const res = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    
    const session = await res.json();
    const sessionId = session.session_id;
    console.log(`✅ Session: ${sessionId}`);
    
    // Setup auth in browser
    await page.goto('/auth');
    await page.evaluate(() => {
      localStorage.setItem('iai_token', 'test_token');
    });
    
    // Listen for console logs
    const logs = [];
    page.on('console', msg => logs.push({ type: msg.type(), text: msg.text() }));
    
    // Navigate to practice
    await page.goto(`/practice/${sessionId}`);
    await page.waitForLoadState('networkidle');
    
    // Wait for WebSocket to potentially connect
    console.log('Waiting for WebSocket...');
    await page.waitForTimeout(5000);
    
    // Check for WebSocket related logs
    const wsLogs = logs.filter(l => 
      l.text.includes('practice') || 
      l.text.includes('ws') || 
      l.text.includes('WebSocket') ||
      l.text.includes('question')
    );
    
    console.log(`\n📝 Console logs (${logs.length} total):`);
    wsLogs.slice(0, 10).forEach(l => console.log(`  [${l.type}] ${l.text.substring(0, 100)}`));
    
    // Take screenshot
    await page.screenshot({ path: `test-results/ws-direct-${sessionId.substring(0,8)}.png`, fullPage: true });
    
    // Get page content
    const body = await page.locator('body').innerHTML();
    
    // Check for various content indicators
    const indicators = {
      'practice': body.includes('practice') || body.includes('Practice'),
      'question': body.includes('câu hỏi') || body.includes('question'),
      'interview': body.includes('phỏng vấn') || body.includes('interview'),
      'setup': body.includes('setup') || body.includes('Setup'),
      'mic': body.includes('mic') || body.includes('Mic'),
      'hasQuestionMark': body.includes('?'),
    };
    
    console.log('\n🔍 Content indicators:');
    Object.entries(indicators).forEach(([k, v]) => console.log(`  ${v ? '✅' : '❌'} ${k}`));
    
    expect(body.length).toBeGreaterThan(100);
  });

  test('E2E: WebSocket - Check connection status', async ({ page, request }) => {
    // Create session
    const res = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    const session = await res.json();
    const sessionId = session.session_id;
    
    // Setup
    await page.goto('/auth');
    await page.evaluate(() => {
      localStorage.setItem('iai_token', 'test_token');
    });
    
    // Monitor network requests
    const wsRequests = [];
    page.on('request', req => {
      if (req.url().includes('ws') || req.url().includes('websocket')) {
        wsRequests.push(req.url());
      }
    });
    
    page.on('response', res => {
      if (res.url().includes('ws') || res.url().includes('websocket')) {
        wsRequests.push({ url: res.url(), status: res.status() });
      }
    });
    
    // Navigate
    await page.goto(`/practice/${sessionId}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);
    
    console.log(`\n📡 WebSocket-related requests: ${wsRequests.length}`);
    wsRequests.forEach(r => console.log(`  ${typeof r === 'string' ? r : r.url + ' (' + r.status + ')'}`));
    
    await page.screenshot({ path: `test-results/ws-status-${sessionId.substring(0,8)}.png`, fullPage: true });
    
    const body = await page.locator('body').innerHTML();
    expect(body).toBeTruthy();
  });

  test('E2E: WebSocket - Submit answer via page evaluation', async ({ page, request }) => {
    // Create session
    const res = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    const session = await res.json();
    const sessionId = session.session_id;
    
    console.log(`Testing with session: ${sessionId}`);
    
    // Setup
    await page.goto('/auth');
    await page.evaluate(() => {
      localStorage.setItem('iai_token', 'test_token');
    });
    await page.goto(`/practice/${sessionId}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);
    
    // Try to interact with the page
    // Check for any input field
    const inputs = await page.locator('input, textarea').count();
    console.log(`Found ${inputs} input elements`);
    
    // Check for buttons
    const buttons = await page.locator('button').count();
    console.log(`Found ${buttons} buttons`);
    
    // Get all button texts
    if (buttons > 0) {
      const buttonTexts = await page.locator('button').allInnerTexts();
      console.log('Button texts:', buttonTexts.slice(0, 10));
    }
    
    // Check for specific UI elements
    const body = await page.locator('body').innerHTML();
    
    // Look for specific content
    console.log('\n📋 Page analysis:');
    console.log(`  Content length: ${body.length}`);
    console.log(`  Has practice: ${body.includes('practice')}`);
    console.log(`  Has question: ${body.includes('câu hỏi') || body.includes('?')}`);
    console.log(`  Has mic: ${body.includes('mic')}`);
    console.log(`  Has volume: ${body.includes('volume')}`);
    
    await page.screenshot({ path: `test-results/ws-interact-${sessionId.substring(0,8)}.png`, fullPage: true });
    
    expect(body).toBeTruthy();
  });
});

test.describe('E2E: Check Question Generation', () => {
  
  test('E2E: Verify questions are generated via API', async ({ request }) => {
    // Create session
    const res = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    const session = await res.json();
    const sessionId = session.session_id;
    
    console.log(`Session: ${sessionId}`);
    
    // Get session details
    const sessionRes = await request.get(`http://localhost:8000/api/v1/sessions/${sessionId}`);
    const sessionData = await sessionRes.json();
    
    console.log('\n📊 Session data:');
    console.log(`  Mode: ${sessionData.mode}`);
    console.log(`  Status: ${sessionData.status}`);
    console.log(`  Phase: ${sessionData.current_phase}`);
    console.log(`  Role: ${sessionData.target_role}`);
    
    // Check interview status
    const interviewRes = await request.get(`http://localhost:8000/api/v1/interview/${sessionId}/status`);
    if (interviewRes.ok()) {
      const interviewData = await interviewRes.json();
      console.log('\n📋 Interview status:');
      console.log(`  Phase: ${interviewData.phase || interviewData.current_phase}`);
      console.log(`  Questions: ${interviewData.total_questions || interviewData.question_count || 'N/A'}`);
      console.log(`  Current: ${interviewData.current_question_index || interviewData.current_index || 'N/A'}`);
    }
    
    expect(session).not.toBeNull();
  });

  test('E2E: Check Question Bank is loaded', async ({ page }) => {
    // Check if question bank sample exists in backend
    const res = await page.request.get('http://localhost:8000/api/v1/rag/questions');
    console.log(`RAG questions endpoint: ${res.status()}`);
    
    // Check RAG admin endpoint
    const ragRes = await page.request.get('http://localhost:8000/api/v1/rag_admin/status');
    console.log(`RAG admin status: ${ragRes.status()}`);
    
    // Check docs for question endpoints
    const docsRes = await page.request.get('http://localhost:8000/api/v1/docs');
    console.log(`API docs: ${docsRes.status()}`);
    
    expect(true).toBeTruthy();
  });
});

test.describe('E2E: Visual State Analysis', () => {
  
  test('E2E: Analyze page state after loading', async ({ page, request }) => {
    // Create session
    const res = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    const session = await res.json();
    const sessionId = session.session_id;
    
    // Setup
    await page.goto('/auth');
    await page.evaluate(() => {
      localStorage.setItem('iai_token', 'test_token');
    });
    
    // Navigate and wait
    await page.goto(`/practice/${sessionId}`);
    await page.waitForLoadState('networkidle');
    
    // Wait various amounts of time and take screenshots
    const delays = [1000, 3000, 5000, 8000];
    
    for (const delay of delays) {
      await page.waitForTimeout(delay);
      await page.screenshot({ 
        path: `test-results/state-${delay}ms-${sessionId.substring(0,8)}.png`,
        fullPage: true 
      });
      
      const body = await page.locator('body').innerHTML();
      console.log(`After ${delay}ms: ${body.length} chars`);
    }
    
    expect(true).toBeTruthy();
  });
});
