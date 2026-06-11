/**
 * Playwright E2E Simulation: Full Meet Mode x3 sessions via Frontend
 * Flow: create session API -> navigate to /meet/{id} -> monitor -> report page
 */
import { test, expect } from '@playwright/test';

const API = 'http://localhost:8000/api/v1';
const BASE = 'http://localhost:3000';

async function getAuthToken(page) {
  const email = `pw_meet_${Date.now()}@test.com`;
  const password = 'TestPass123!';
  const name = 'Playwright Meet Test';

  const reg = await page.request.post(`${API}/auth/register`, {
    data: { email, password, name, full_name: name }
  });

  if (!reg.ok()) {
    const login = await page.request.post(`${API}/auth/login`, {
      data: { email: 'test@example.com', password: 'password123' }
    });
    if (login.ok()) {
      const d = await login.json();
      return { token: d.access_token || d.token, userId: 1 };
    }
    throw new Error(`Auth failed: ${reg.status()}`);
  }

  const d = await reg.json();
  return { token: d.access_token || d.token, userId: d.id || 1 };
}

async function createMeetSession(page, token, sessionIdx) {
  const resp = await page.request.post(`${API}/sessions/`, {
    data: {
      candidate_name: `Playwright Meet Candidate ${sessionIdx}`,
      target_role: 'Backend Engineer',
      target_industry: 'Technology',
      language: 'vi',
      mode: 'mock',
      jd_text: '',
      max_duration_min: 20,
      max_questions: 8,
      practice_topics: ['STAR storytelling', 'Problem solving'],
    },
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!resp.ok()) {
    throw new Error(`Session failed: ${resp.status()} ${await resp.text()}`);
  }

  const data = await resp.json();
  return data.session_id;
}

async function setupAuth(page, token, userId = 1) {
  await page.goto('/auth');
  await page.evaluate(([t, uid]) => {
    localStorage.setItem('iai_token', t);
    localStorage.setItem('user', JSON.stringify({
      id: uid,
      email: 'pw_meet@test.com',
      name: 'Playwright Meet',
      full_name: 'Playwright Meet',
      is_admin: false,
    }));
  }, [token, userId]);
}

// ── Meet Session Runner ──────────────────────────────────────
async function runMeetSession(page, sessionIdx, token) {
  const startTime = Date.now();
  console.log(`[meet-f${sessionIdx}] Starting frontend meet session...`);

  let sessionId;
  try {
    sessionId = await createMeetSession(page, token, sessionIdx);
    console.log(`[meet-f${sessionIdx}] Session created: ${sessionId}`);
  } catch (e) {
    console.error(`[meet-f${sessionIdx}] Failed: ${e.message}`);
    return { success: false, sessionId: null, error: e.message, elapsed_sec: 0 };
  }

  await setupAuth(page, token);
  await page.goto(`${BASE}/meet/${sessionId}`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);

  console.log(`[meet-f${sessionIdx}] On page: ${page.url()}`);

  // Monitor for up to 2.5 minutes
  const deadline = Date.now() + 150000;
  let lastLog = Date.now();
  let ended = false;
  let phaseSeen = null;

  while (Date.now() < deadline && !ended) {
    await page.waitForTimeout(2000);

    const url = page.url();

    // Check navigation to report
    if (url.includes('/report/')) {
      console.log(`[meet-f${sessionIdx}] Reached report page!`);
      ended = true;
      break;
    }

    // Check if left meet page
    if (!url.includes('/meet/') && !url.includes('/report/')) {
      console.log(`[meet-f${sessionIdx}] Left meet page: ${url}`);
      break;
    }

    // Check for ended overlay
    const endedOverlay = await page.locator('text=/Kết thúc|ended/i').isVisible().catch(() => false);
    if (endedOverlay) {
      console.log(`[meet-f${sessionIdx}] Ended overlay visible`);
      ended = true;
      break;
    }

    // Try mic interaction
    const micBtns = await page.locator('button').all();
    for (const btn of micBtns) {
      const isVisible = await btn.isVisible().catch(() => false);
      if (!isVisible) continue;

      const innerText = await btn.textContent().catch(() => '');
      const combined = `${innerText}`.toLowerCase();

      if (combined.includes('mic') && !combined.includes('off')) {
        const bg = await btn.evaluate(el => getComputedStyle(el).backgroundColor).catch(() => '');
        const isRed = bg.includes('244');
        if (!isRed) {
          try {
            await btn.click();
            await page.waitForTimeout(1500);
            // stop
            const allBtns = await page.locator('button').all();
            for (const b of allBtns) {
              const t = await b.textContent().catch(() => '');
              if (t.toLowerCase().includes('mic')) {
                await b.click().catch(() => {});
                break;
              }
            }
          } catch (e) {
            // ignore
          }
          break;
        }
      }
    }

    if (Date.now() - lastLog > 8000) {
      console.log(`[meet-f${sessionIdx}] url=${url.substring(0, 70)}`);
      lastLog = Date.now();
    }
  }

  const elapsed = (Date.now() - startTime) / 1000;
  const reachedReport = page.url().includes('/report/');

  console.log(`[meet-f${sessionIdx}] Done in ${elapsed.toFixed(1)}s, report=${reachedReport}`);
  return {
    success: reachedReport,
    sessionId,
    elapsed_sec: elapsed,
    url: page.url(),
  };
}

// ── Tests ─────────────────────────────────────────────────────
test.describe('Meet Mode E2E - 3 Frontend Sessions', () => {

  test.setTimeout(600000);

  test('Session 1: Meet frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runMeetSession(page, 1, token);
    console.log('[meet-f1] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/meet/');
  });

  test('Session 2: Meet frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runMeetSession(page, 2, token);
    console.log('[meet-f2] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/meet/');
  });

  test('Session 3: Meet frontend flow', async ({ page }) => {
    const { token, userId } = await getAuthToken(page);
    const result = await runMeetSession(page, 3, token);
    console.log('[meet-f3] Result:', JSON.stringify(result, null, 2));
    expect(result.sessionId).toBeTruthy();
    expect(result.url).toContain('/meet/');
  });
});
