/**
 * Playwright E2E Simulation: Full Practice Mode x3 sessions via Frontend
 * Flow: create session API -> navigate to /practice/{id} -> auto-answer -> report page
 */
import { test, expect } from '@playwright/test';

const API = 'http://localhost:8000/api/v1';
const BASE = 'http://localhost:3000';
const BACKEND = 'http://localhost:8000';

// Create a test user and get real token
async function getAuthToken(page) {
  const email = `pw_test_${Date.now()}@test.com`;
  const password = 'TestPass123!';
  const name = 'Playwright Test';

  // Register
  const reg = await page.request.post(`${API}/auth/register`, {
    data: { email, password, name, full_name: name }
  });

  if (!reg.ok()) {
    // Try login with existing
    const login = await page.request.post(`${API}/auth/login`, {
      data: { email: 'test@example.com', password: 'password123' }
    });
    if (login.ok()) {
      const d = await login.json();
      return { token: d.access_token || d.token, userId: 1 };
    }
    throw new Error(`Auth failed: ${reg.status()} ${await reg.text()}`);
  }

  const d = await reg.json();
  return { token: d.access_token || d.token, userId: d.id || 1 };
}

// Create a practice session
async function createPracticeSession(page, token, sessionIdx) {
  const resp = await page.request.post(`${API}/sessions/`, {
    data: {
      candidate_name: `Playwright Candidate ${sessionIdx}`,
      target_role: 'Backend Engineer',
      target_industry: 'Technology',
      language: 'vi',
      mode: 'practice',
      practice_topics: ['behavioral', 'technical'],
      practice_skills: ['System Design', 'API Development'],
      difficulty: 'medium',
      jd_text: 'Practice Topics: behavioral, technical\nSkills: System Design, API Development',
      max_duration_min: 10,
      max_questions: 5,
    },
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!resp.ok()) {
    const txt = await resp.text();
    throw new Error(`Session create failed: ${resp.status()} ${txt}`);
  }

  const data = await resp.json();
  return data.session_id;
}

// Set up auth in localStorage (using real token for API, mock for page state)
async function setupAuth(page, token, userId = 1) {
  await page.goto('/auth');
  await page.evaluate(([t, uid]) => {
    localStorage.setItem('iai_token', t);
    localStorage.setItem('user', JSON.stringify({
      id: uid,
      email: 'pw_test@test.com',
      name: 'Playwright Test',
      full_name: 'Playwright Test',
      is_admin: false,
    }));
  }, [token, userId]);
}

// ── Practice Session Runner ─────────────────────────────────────
async function runPracticeSession(page, sessionIdx, token) {
  const startTime = Date.now();
  console.log(`[practice-f${sessionIdx}] Starting frontend practice session...`);

  // 1. Create session via API
  let sessionId;
  try {
    sessionId = await createPracticeSession(page, token, sessionIdx);
    console.log(`[practice-f${sessionIdx}] Session created: ${sessionId}`);
  } catch (e) {
    console.error(`[practice-f${sessionIdx}] Failed: ${e.message}`);
    return { success: false, sessionId: null, error: e.message, elapsed_sec: 0 };
  }

  // 2. Navigate directly to practice page with session ID
  await setupAuth(page, token);
  await page.goto(`${BASE}/practice/${sessionId}`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(3000);

  console.log(`[practice-f${sessionIdx}] On page: ${page.url()}`);

  // 3. Monitor for events - poll for up to 2 minutes
  const deadline = Date.now() + 120000;
  let lastLog = Date.now();
  let questionsHandled = 0;
  let ended = false;

  while (Date.now() < deadline && !ended) {
    await page.waitForTimeout(2000);

    const url = page.url();

    // Check if navigated to report
    if (url.includes('/practice-report/')) {
      console.log(`[practice-f${sessionIdx}] Reached report page!`);
      ended = true;
      break;
    }

    // Check if navigated elsewhere
    if (!url.includes('/practice/') && !url.includes('/practice-report/')) {
      console.log(`[practice-f${sessionIdx}] Left practice page: ${url}`);
      break;
    }

    // Try to interact with mic button to auto-answer
    const micBtns = await page.locator('button').all();
    for (const btn of micBtns) {
      const isVisible = await btn.isVisible().catch(() => false);
      if (!isVisible) continue;

      const innerText = await btn.textContent().catch(() => '');
      const ariaLabel = await btn.getAttribute('aria-label').catch(() => '');
      const title = await btn.getAttribute('title').catch(() => '');
      const combined = `${innerText} ${ariaLabel} ${title}`.toLowerCase();

      // Look for mic button with mic ON (not muted)
      if (combined.includes('mic')) {
        const bg = await btn.evaluate(el => getComputedStyle(el).backgroundColor).catch(() => '');
        // If mic is ON (no red bg) and not currently recording
        const isRed = bg.includes('244'); // rgb(244,...) = red = muted
        if (!isRed) {
          try {
            // Click mic -> start recording
            await btn.click();
            await page.waitForTimeout(1500);

            // Click again -> stop recording
            const allBtns = await page.locator('button').all();
            for (const b of allBtns) {
              const t = await b.textContent().catch(() => '');
              if (t.toLowerCase().includes('mic')) {
                await b.click().catch(() => {});
                break;
              }
            }

            questionsHandled++;
            console.log(`[practice-f${sessionIdx}] Mic interaction #${questionsHandled}`);
          } catch (e) {
            // ignore
          }
          break;
        }
      }
    }

    if (Date.now() - lastLog > 8000) {
      console.log(`[practice-f${sessionIdx}] Progress: q=${questionsHandled} url=${url.substring(0, 70)}`);
      lastLog = Date.now();
    }
  }

  const elapsed = (Date.now() - startTime) / 1000;
  const reachedReport = page.url().includes('/practice-report/');

  console.log(`[practice-f${sessionIdx}] Done in ${elapsed.toFixed(1)}s, report=${reachedReport}`);
  return {
    success: reachedReport,
    sessionId,
    questionsHandled,
    elapsed_sec: elapsed,
    url: page.url(),
  };
}

// ── Tests ──────────────────────────────────────────────────────
test.describe('Practice Mode E2E - 3 Frontend Sessions', () => {

  test.setTimeout(600000); // 10 min total

  test('Session 1: Practice frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runPracticeSession(page, 1, token);
    console.log('[practice-f1] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/practice/');
  });

  test('Session 2: Practice frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runPracticeSession(page, 2, token);
    console.log('[practice-f2] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/practice/');
  });

  test('Session 3: Practice frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runPracticeSession(page, 3, token);
    console.log('[practice-f3] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/practice/');
  });
});
