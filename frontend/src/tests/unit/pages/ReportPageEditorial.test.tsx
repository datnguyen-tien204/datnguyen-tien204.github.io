// src/tests/unit/pages/ReportPageEditorial.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';

vi.mock('../../../services/api', () => ({
  getReport: vi.fn(),
  getSession: vi.fn(),
  getCVSummary: vi.fn(),
  saveProgressReport: vi.fn(),
}));

import { getReport, getSession, getCVSummary } from '../../../services/api';
import ReportPageEditorial from '../../../pages/ReportPageEditorial';

const mockReport = {
  report_id: 'r1',
  session_id: 'session-123',
  candidate_name: 'Test User',
  target_role: 'Software Engineer',
  overall_score: 7.5,
  dimensions: [
    { name: 'STAR', score: 7.5, feedback: 'Cấu trúc tốt' },
    { name: 'Eye Contact', score: 8.0, feedback: 'Tốt' },
  ],
  strengths: ['Giao tiếp tốt'],
  weaknesses: ['Thiếu số liệu'],
  action_plan: ['Thêm metrics'],
  overall_feedback: 'Khá tốt',
  total_questions_asked: 8,
  session_duration_min: 20.0,
  total_sessions_count: 2,
  is_first_session: false,
  milestones: [],
  recurring_weaknesses: [],
  improvement_roadmap: [],
};

const renderPage = (report = mockReport) => {
  (getReport as any).mockResolvedValueOnce(report);
  (getSession as any).mockResolvedValueOnce({ session_id: 'session-123' });
  (getCVSummary as any).mockResolvedValueOnce(null);
  return render(<BrowserRouter><ReportPageEditorial /></BrowserRouter>);
};

const renderLoadedPage = async (report = mockReport) => {
  const view = renderPage(report);
  await waitFor(() => expect(screen.queryByText(/Generating interview report/i)).not.toBeInTheDocument());
  return view;
};

describe('ReportPageEditorial — edge cases', () => {
  it('renders with no dimensions', async () => {
    await renderLoadedPage({ ...mockReport, dimensions: [] });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders very long overall_feedback', async () => {
    const longFeedback = 'A'.repeat(10000);
    await renderLoadedPage({ ...mockReport, overall_feedback: longFeedback });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders dimensions with missing fields', async () => {
    await renderLoadedPage({
      ...mockReport,
      dimensions: [
        { name: 'STAR' },
        { score: 7.0 },
        {},
      ],
    });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score at 0', async () => {
    await renderLoadedPage({ ...mockReport, overall_score: 0 });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score at 10', async () => {
    await renderLoadedPage({ ...mockReport, overall_score: 10 });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders empty milestones array', async () => {
    await renderLoadedPage({ ...mockReport, milestones: [] });
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders mixed language text', async () => {
    await renderLoadedPage({
      ...mockReport,
      strengths: ['Good communication', 'Kỹ năng tốt'],
      weaknesses: ['Lack of data', 'Thiếu ví dụ'],
    });
    expect(screen.container.textContent).toBeTruthy();
  });
});
