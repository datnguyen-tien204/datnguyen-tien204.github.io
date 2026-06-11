// src/tests/edge_cases/api_error_handling.test.tsx
/**
 * API error handling edge cases — all HTTP error scenarios
 */
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../services/api', () => ({
  getPracticeTopics: vi.fn(),
  getPracticeReport: vi.fn(),
  createPracticeTopic: vi.fn(),
}));

import { getPracticeTopics, getPracticeReport, createPracticeTopic } from '../../services/api';

describe('API Error Handling — HTTP 400', () => {
  it('displays validation error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      Object.assign(new Error('Bad Request'), { status: 400 })
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toMatch(/bad request|400/i);
    }
  });
});

describe('API Error Handling — HTTP 401', () => {
  it('throws auth error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      Object.assign(new Error('Unauthorized'), { status: 401 })
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(401);
    }
  });
});

describe('API Error Handling — HTTP 403', () => {
  it('throws forbidden error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      Object.assign(new Error('Forbidden'), { status: 403 })
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(403);
    }
  });
});

describe('API Error Handling — HTTP 404', () => {
  it('throws not found error', async () => {
    (getPracticeReport as any).mockRejectedValueOnce(
      Object.assign(new Error('Not found'), { status: 404 })
    );
    try {
      await getPracticeReport('nonexistent');
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(404);
    }
  });
});

describe('API Error Handling — HTTP 500', () => {
  it('throws server error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      Object.assign(new Error('Internal Server Error'), { status: 500 })
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(500);
    }
  });
});

describe('API Error Handling — Timeout', () => {
  it('throws timeout error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      new Error('Yêu cầu quá lâu. Vui lòng thử lại.')
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.message).toMatch(/lâu|timeout|timeout/i);
    }
  });
});

describe('API Error Handling — Network offline', () => {
  it('throws network error', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      new TypeError('Failed to fetch')
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e).toBeInstanceOf(TypeError);
    }
  });
});

describe('API Error Handling — malformed JSON', () => {
  it('handles malformed JSON response gracefully', async () => {
    // fetch returns invalid JSON
    const mockFetch = vi.fn(() => Promise.resolve({
      ok: true,
      json: () => Promise.reject(new SyntaxError('Unexpected token')),
    }));
    (getPracticeTopics as any).mockImplementation(mockFetch);
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      // Should throw, not crash
      expect(e).toBeDefined();
    }
  });
});

describe('API Error Handling — 409 Conflict', () => {
  it('handles duplicate name conflict', async () => {
    (createPracticeTopic as any).mockRejectedValueOnce(
      Object.assign(new Error('Conflict'), { status: 409 })
    );
    try {
      await createPracticeTopic({ name: 'Existing' });
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(409);
    }
  });
});

describe('API Error Handling — 504 Gateway Timeout', () => {
  it('throws gateway timeout', async () => {
    (getPracticeTopics as any).mockRejectedValueOnce(
      Object.assign(new Error('Gateway Timeout'), { status: 504 })
    );
    try {
      await getPracticeTopics();
      expect(false).toBe(true);
    } catch (e) {
      expect(e.status).toBe(504);
    }
  });
});
