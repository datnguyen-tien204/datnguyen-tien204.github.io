import { test, expect } from '@playwright/test';

const API = 'http://localhost:8000/api/v1';

function wavBase64(seconds = 4, sampleRate = 24000) {
  const sampleCount = Math.floor(seconds * sampleRate);
  const dataSize = sampleCount * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  return buffer.toString('base64');
}

async function getAuthToken(page) {
  const email = `pw_media_${Date.now()}_${Math.random().toString(16).slice(2)}@test.com`;
  const password = 'TestPass123!';
  const name = 'Playwright Media Cleanup';

  const reg = await page.request.post(`${API}/auth/register`, {
    data: { email, password, name, full_name: name },
  });
  if (!reg.ok()) {
    throw new Error(`Auth failed: ${reg.status()} ${await reg.text()}`);
  }
  const data = await reg.json();
  return { token: data.access_token || data.token, userId: data.id || 1 };
}

async function setupAuth(page, token, userId) {
  await page.goto('/auth');
  await page.evaluate(([t, uid]) => {
    localStorage.setItem('iai_token', t);
    localStorage.setItem('user', JSON.stringify({
      id: uid,
      email: 'pw_media@test.com',
      name: 'Playwright Media Cleanup',
      full_name: 'Playwright Media Cleanup',
      is_admin: false,
    }));
  }, [token, userId]);
}

async function createSession(page, token, mode) {
  const resp = await page.request.post(`${API}/sessions/`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      candidate_name: `Media Cleanup ${mode}`,
      target_role: 'Backend Engineer',
      target_industry: 'Technology',
      language: 'vi',
      mode,
      jd_text: '',
      practice_topics: ['technical'],
      practice_skills: ['API Development'],
      max_duration_min: 10,
      max_questions: 3,
    },
  });
  if (!resp.ok()) {
    throw new Error(`Session create failed: ${resp.status()} ${await resp.text()}`);
  }
  const data = await resp.json();
  return data.session_id;
}

async function installMediaMocks(page) {
  await page.addInitScript(() => {
    window.__mediaCleanup = {
      streams: [],
      stoppedTracks: 0,
      audioStarts: 0,
      audioStops: 0,
    };
    window.__mediaCleanupStoppedTracks = new WeakSet();
    window.__mediaCleanupStoppedTrackIds = new Set();

    const wrapTrack = (track) => {
      const originalStop = track.stop.bind(track);
      track.stop = () => {
        if (!track.__codexStopped) {
          track.__codexStopped = true;
          window.__mediaCleanupStoppedTracks.add(track);
          window.__mediaCleanupStoppedTrackIds.add(track.id);
          window.__mediaCleanup.stoppedTracks += 1;
        }
        originalStop();
      };
      return track;
    };

    const makeVideoStream = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 180;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#14213d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const stream = canvas.captureStream(5);
      stream.getTracks().forEach(wrapTrack);
      return stream;
    };

    const makeAudioStream = () => {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextCtor();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.001;
      const destination = ctx.createMediaStreamDestination();
      oscillator.connect(gain).connect(destination);
      oscillator.start();
      destination.stream.getTracks().forEach(wrapTrack);
      return destination.stream;
    };

    navigator.mediaDevices = navigator.mediaDevices || {};
    navigator.mediaDevices.getUserMedia = async (constraints = {}) => {
      const stream = constraints.video && !constraints.audio ? makeVideoStream() : makeAudioStream();
      window.__mediaCleanup.streams.push(stream);
      return stream;
    };

    const patchAudioStop = () => {
      if (!window.AudioBufferSourceNode?.prototype || window.__mediaCleanupAudioPatched) return;
      window.__mediaCleanupAudioPatched = true;
      const originalStart = window.AudioBufferSourceNode.prototype.start;
      const originalStop = window.AudioBufferSourceNode.prototype.stop;
      window.AudioBufferSourceNode.prototype.start = function patchedStart(...args) {
        window.__mediaCleanup.audioStarts += 1;
        return originalStart.apply(this, args);
      };
      window.AudioBufferSourceNode.prototype.stop = function patchedStop(...args) {
        window.__mediaCleanup.audioStops += 1;
        return originalStop.apply(this, args);
      };
    };
    patchAudioStop();
  });
}

async function mockLongTts(page) {
  const audio = wavBase64(5);
  await page.route('**/api/v1/tts/speak', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ audio_base64: audio, sample_rate: 24000 }),
    });
  });
}

async function cleanupState(page) {
  return page.evaluate(() => {
    const activeTracks = window.__mediaCleanup.streams
      .flatMap((stream) => stream.getTracks())
      .filter((track) => !window.__mediaCleanupStoppedTracks.has(track) && !window.__mediaCleanupStoppedTrackIds.has(track.id)).length;
    const activeTrackDetails = window.__mediaCleanup.streams
      .flatMap((stream, streamIndex) => stream.getTracks().map((track) => ({
        streamIndex,
        kind: track.kind,
        readyState: track.readyState,
        enabled: track.enabled,
        stopped: window.__mediaCleanupStoppedTracks.has(track) || window.__mediaCleanupStoppedTrackIds.has(track.id),
      })))
      .filter((track) => !track.stopped);
    const videoSrcObjects = Array.from(document.querySelectorAll('video'))
      .filter((video) => video.srcObject).length;
    return {
      activeTracks,
      activeTrackDetails,
      videoSrcObjects,
      stoppedTracks: window.__mediaCleanup.stoppedTracks,
      audioStarts: window.__mediaCleanup.audioStarts,
      audioStops: window.__mediaCleanup.audioStops,
    };
  });
}

test.describe('Media cleanup on end', () => {
  test('practice end stops camera, mic, and currently playing TTS', async ({ page }) => {
    await installMediaMocks(page);
    await mockLongTts(page);
    const { token, userId } = await getAuthToken(page);
    const sessionId = await createSession(page, token, 'practice');
    await setupAuth(page, token, userId);

    await page.goto(`/practice/${sessionId}`);
    await expect(page.getByText('Rời')).toBeVisible({ timeout: 30000 });
    await page.waitForFunction(() => window.__mediaCleanup.streams.length > 0, null, { timeout: 30000 });
    await page.waitForFunction(() => window.__mediaCleanup.audioStarts > 0, null, { timeout: 30000 });

    await page.getByText('Rời').click();
    await expect.poll(() => cleanupState(page), { timeout: 5000 }).toMatchObject({
      activeTracks: 0,
      videoSrcObjects: 0,
    });
    const state = await cleanupState(page);
    expect(state.stoppedTracks).toBeGreaterThan(0);
    expect(state.audioStops).toBeGreaterThan(0);
  });

  test('meet end stops camera, mic, and currently playing TTS', async ({ page }) => {
    await installMediaMocks(page);
    await mockLongTts(page);
    const { token, userId } = await getAuthToken(page);
    const sessionId = await createSession(page, token, 'mock');
    await setupAuth(page, token, userId);

    await page.goto(`/meet/${sessionId}`);
    await expect(page.getByText('Rời')).toBeVisible({ timeout: 30000 });
    await page.waitForFunction(() => window.__mediaCleanup.streams.length > 0, null, { timeout: 30000 });
    await page.waitForFunction(() => window.__mediaCleanup.audioStarts > 0, null, { timeout: 30000 });

    await page.getByText('Rời').click();
    await expect.poll(() => cleanupState(page), { timeout: 5000 }).toMatchObject({
      activeTracks: 0,
      videoSrcObjects: 0,
    });
    const state = await cleanupState(page);
    expect(state.stoppedTracks).toBeGreaterThan(0);
    expect(state.audioStops).toBeGreaterThan(0);
  });
});
