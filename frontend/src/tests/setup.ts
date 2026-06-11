// src/tests/setup.ts
// Vitest setup file for frontend unit/integration tests
import { afterEach, beforeAll, afterAll, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import React from 'react';

(globalThis as any).React = React;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

Object.defineProperty(screen, 'container', {
  configurable: true,
  get() {
    const body = document.body as HTMLElement & {
      queryByText?: typeof screen.queryByText;
    };
    body.queryByText = screen.queryByText.bind(screen);
    return body;
  },
});

// ── Global test setup ──────────────────────────────────────────────────────
vi.setConfig({ testTimeout: 15000, hookTimeout: 10000 });

// ── Cleanup ────────────────────────────────────────────────────────────────
afterEach(async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  cleanup();
  vi.restoreAllMocks();
});

// ── Mock window.matchMedia ───────────────────────────────────────────────
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// ── Mock localStorage ───────────────────────────────────────────────────
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] ?? null),
    setItem: vi.fn((key, value) => {
      const stringValue = String(value);
      if (stringValue.length > 5 * 1024 * 1024) {
        const error = new DOMException('Quota exceeded', 'QuotaExceededError');
        throw error;
      }
      store[key] = stringValue;
    }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    get length() { return Object.keys(store).length; },
    key: vi.fn((i) => Object.keys(store)[i] ?? null),
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });
Object.defineProperty(window, 'sessionStorage', { value: localStorageMock });

// ── Mock WebSocket ─────────────────────────────────────────────────────
class MockWebSocket extends EventTarget {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readyState = MockWebSocket.CONNECTING;
  url = '';
  onopen = null;
  onclose = null;
  onerror = null;
  onmessage = null;
  constructor(url) {
    super();
    this.url = url;
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN;
      this.dispatchEvent(new Event('open'));
    }, 10);
  }
  send(_data) { /* no-op */ }
  close() {
    this.readyState = MockWebSocket.CLOSED;
    this.dispatchEvent(new CloseEvent('close'));
  }
}
window.WebSocket = MockWebSocket as any;

// ── Mock fetch ───────────────────────────────────────────────────────
const fetchMock = vi.fn();
window.fetch = fetchMock;

// ── Mock crypto.randomUUID ─────────────────────────────────────────────
if (!crypto.randomUUID) {
  Object.defineProperty(crypto, 'randomUUID', {
    value: vi.fn(() => `mock-uuid-${Math.random().toString(36).slice(2)}`),
  });
}

// ── Mock ResizeObserver ───────────────────────────────────────────────
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = MockResizeObserver;

// ── Mock IntersectionObserver ───────────────────────────────────────────
class MockIntersectionObserver extends EventTarget {
  constructor() { super(); }
  observe() {}
  unobserve() {}
  disconnect() {}
  readonly threshold = 0;
  readonly root = null;
  readonly rootMargin = '';
}
window.IntersectionObserver = MockIntersectionObserver as any;

// ── Mock navigator.clipboard ────────────────────────────────────────────
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: vi.fn(() => Promise.resolve()),
    readText: vi.fn(() => Promise.resolve('')),
  },
  writable: true,
  configurable: true,
});

// ── Mock AudioContext ─────────────────────────────────────────────────
class MockAudioContext {
  createAnalyser() { return { frequencyBinCount: 0, getByteFrequencyData: vi.fn() }; }
  decodeAudioData() { return Promise.resolve({ duration: 1 }); }
}
window.AudioContext = MockAudioContext as any;
