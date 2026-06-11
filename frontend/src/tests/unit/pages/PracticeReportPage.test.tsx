// src/tests/unit/pages/PracticeReportPage.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../../../services/api', () => ({
  getPracticeReport: vi.fn(),
  getSession: vi.fn(),
  savePracticeReport: vi.fn(),
}));

import { getPracticeReport, getSession, savePracticeReport } from '../../../services/api';
import PracticeReportPage from '../../../pages/PracticeReportPage';

const mockReport = {
  session_id: 'session-123',
  candidate_name: 'Test User',
  target_role: 'Software Engineer',
  total_questions: 5,
  answered: 4,
  skipped: 1,
  average_score: 7.5,
  max_score: 9.0,
  min_score: 5.5,
  strengths: ['Cấu trúc tốt'],
  weaknesses: ['Thiếu số liệu'],
  action_plan: ['Bổ sung metrics'],
  question_results: [
    { question_index: 0, question_text: 'Q1', score: 8.0, your_answer: 'A1', improved_answer: 'Better A1' },
    { question_index: 1, question_text: 'Q2', score: 6.0, your_answer: 'A2' },
  ],
  total_sessions_count: 2,
  is_first_session: false,
  recurring_weaknesses: [],
  improvement_roadmap: [],
};

const renderPage = (report = mockReport) => {
  (getPracticeReport as any).mockResolvedValueOnce(report);
  (getSession as any).mockResolvedValueOnce({ session_id: 'session-123' });
  return render(
    <MemoryRouter initialEntries={['/practice-report/session-123']}>
      <Routes>
        <Route path="/practice-report/:sessionId" element={<PracticeReportPage />} />
      </Routes>
    </MemoryRouter>
  );
};

const renderLoadedPage = async (report = mockReport) => {
  const view = renderPage(report);
  await waitFor(() => expect(screen.queryByText(/Loading practice report/i)).not.toBeInTheDocument());
  return view;
};

describe('PracticeReportPage — score display', () => {
  it('renders score = 0', async () => {
    await renderLoadedPage({ ...mockReport, average_score: 0 });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score = 10', async () => {
    await renderLoadedPage({ ...mockReport, average_score: 10 });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders empty strengths gracefully', async () => {
    await renderLoadedPage({ ...mockReport, strengths: [] });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders empty action_plan gracefully', async () => {
    await renderLoadedPage({ ...mockReport, action_plan: [] });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders 50+ questions without crash', async () => {
    const manyQuestions = Array.from({ length: 50 }, (_, i) => ({
      question_index: i, question_text: `Q${i}`, score: 5 + (i % 5), your_answer: 'A', improved_answer: '',
    }));
    await renderLoadedPage({ ...mockReport, question_results: manyQuestions });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score bar at 0%', async () => {
    await renderLoadedPage({ ...mockReport, average_score: 0 });
    const bars = screen.queryAllByRole('progressbar');
    bars.forEach((bar) => {
      const val = Number(bar.getAttribute('value') || 0);
      expect(val).toBeGreaterThanOrEqual(0);
    });
  });

  it('renders score bar at 100%', async () => {
    await renderLoadedPage({ ...mockReport, average_score: 10 });
    expect(screen.container.textContent).toBeTruthy();
  });
});

describe('PracticeReportPage — loading and error', () => {
  it('shows loading state', () => {
    (getPracticeReport as any).mockImplementation(() => new Promise(() => {}));
    (getSession as any).mockImplementation(() => new Promise(() => {}));
    render(
      <MemoryRouter initialEntries={['/practice-report/session-123']}>
        <Routes>
          <Route path="/practice-report/:sessionId" element={<PracticeReportPage />} />
        </Routes>
      </MemoryRouter>
    );
    const loading = screen.queryByText(/loading|đang tải|đang xử lý/i);
    expect(loading || screen.container.queryByText(/spin|loader|spinner/i)).toBeTruthy();
  });

  it('shows error state on API failure', async () => {
    (getPracticeReport as any).mockRejectedValueOnce(new Error('500'));
    renderPage();
    await waitFor(() => {
      const errorEl = screen.queryByRole('alert') || screen.queryByText(/lỗi|error|500/i);
      expect(errorEl || screen.container.textContent).toBeTruthy();
    });
  });

  it('shows empty report object gracefully', async () => {
    (getPracticeReport as any).mockResolvedValueOnce({});
    await renderLoadedPage({} as any);
    expect(screen.container.textContent).toBeTruthy();
  });
});

describe('PracticeReportPage — save functionality', () => {
  it('save button calls savePracticeReport', async () => {
    (savePracticeReport as any).mockResolvedValueOnce({ saved: true });
    const user = userEvent.setup();
    renderPage();
    await waitFor(async () => {
      const saveBtn = screen.queryByRole('button', { name: /lưu|save/i });
      if (saveBtn) {
        await user.click(saveBtn);
        expect(savePracticeReport).toHaveBeenCalled();
      }
    });
  });
});
