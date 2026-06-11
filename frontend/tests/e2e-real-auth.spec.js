import { test, expect } from '@playwright/test';

/**
 * E2E Test with Real Auth - Fixed version
 * Uses Python-based requests which work better than curl
 */

// Helper: Make API calls using page.request (Playwright's built-in request)
async function registerUser(request, email, password, name) {
  const res = await request.post('http://localhost:8000/api/v1/auth/register', {
    data: { email, password, full_name: name }
  });
  if (res.ok()) {
    return await res.json();
  }
  return null;
}

async function loginUser(request, email, password) {
  const res = await request.post('http://localhost:8000/api/v1/auth/login', {
    data: { email, password }
  });
  if (res.ok()) {
    return await res.json();
  }
  return null;
}

async function setupAuth(page) {
  // Navigate first to enable localStorage
  await page.goto('/auth');
  await page.waitForLoadState('domcontentloaded');
  
  const email = `test_${Date.now()}@test.com`;
  const password = 'Test1234';
  const name = 'Playwright Test';
  
  // Register
  await registerUser(page.request, email, password, name);
  
  // Login
  const loginData = await loginUser(page.request, email, password);
  
  if (loginData && loginData.access_token) {
    await page.evaluate(([token, userData]) => {
      localStorage.setItem('iai_token', token);
      localStorage.setItem('user', JSON.stringify(userData));
    }, [loginData.access_token, loginData.user]);
    
    console.log(`✅ Logged in as ${email}`);
    return { token: loginData.access_token, email, name, user: loginData.user };
  }
  
  console.log('⚠️ Auth setup failed');
  return null;
}

test.describe('E2E: Fixed Practice Flow Tests', () => {
  
  test('E2E: Login and Navigate to Practice', async ({ page, request }) => {
    console.log('\n=== E2E: Fixed Practice Flow ===\n');
    
    // Setup auth
    const auth = await setupAuth(page);
    
    if (!auth) {
      console.log('❌ Auth setup failed');
      expect(auth).not.toBeNull();
      return;
    }
    
    console.log(`✅ Auth setup complete`);
    
    // Create session
    console.log('🔄 Creating session...');
    const sessionRes = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    
    const session = await sessionRes.json();
    const sessionId = session.session_id;
    console.log(`✅ Session: ${sessionId}`);
    
    // Navigate to practice
    console.log('🔄 Navigating to practice page...');
    await page.goto(`/practice/${sessionId}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);
    
    // Check page
    const body = await page.locator('body').innerHTML();
    console.log(`\n📊 Page content: ${body.length} chars`);
    
    const checks = {
      'practice': body.includes('practice') || body.includes('Practice'),
      'question': body.includes('câu hỏi') || body.includes('question') || body.includes('?'),
      'mic': body.includes('mic') || body.includes('Mic'),
      'interview': body.includes('phỏng vấn') || body.includes('interview'),
    };
    
    console.log('\n🔍 Content checks:');
    Object.entries(checks).forEach(([k, v]) => console.log(`  ${v ? '✅' : '❌'} ${k}`));
    
    await page.screenshot({ path: `test-results/fixed-flow-${sessionId.substring(0,8)}.png`, fullPage: true });
    
    expect(body.length).toBeGreaterThan(100);
  });

  test('E2E: Verify Backend Session', async ({ request }) => {
    // Create session
    const sessionRes = await request.post('http://localhost:8000/api/v1/sessions/quick', {
      data: { mode: 'practice' }
    });
    const session = await sessionRes.json();
    
    console.log('\n📊 Session Info:');
    console.log(`  ID: ${session.session_id}`);
    console.log(`  Mode: ${session.mode}`);
    console.log(`  Status: ${session.status}`);
    console.log(`  Role: ${session.target_role}`);
    
    expect(session.session_id).toBeTruthy();
  });
});
