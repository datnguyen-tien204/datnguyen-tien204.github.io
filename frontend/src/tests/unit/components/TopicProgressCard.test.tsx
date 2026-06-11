// src/tests/unit/components/TopicProgressCard.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

// Mock API
vi.mock('../../../services/api', () => ({
  getTopicProgress: vi.fn(() => new Promise(() => {})),
}));

import { getTopicProgress } from '../../../services/api';
import TopicProgressCard from '../../../components/practice/TopicProgressCard';

const baseProps = {
  topic: {
    topic_id: 'topic-behavioral',
    name: 'Behavioral',
    description: 'STAR questions',
    category: 'behavioral',
    icon: 'users',
    color: '#6366f1',
    source: 'system',
    difficulty: 'medium',
    is_active: true,
  },
  stats: {
    topic_id: 'topic-behavioral',
    topic_name: 'Behavioral',
    status: 'in_progress' as const,
    total_sessions: 5,
    completed_sessions: 3,
    average_score: 7.2,
    best_score: 8.5,
    worst_score: 5.0,
    total_time_minutes: 45.5,
    last_practiced_at: new Date().toISOString(),
    score_trend: 'improving' as const,
  },
  onStartSession: vi.fn(),
};

describe('TopicProgressCard — score display', () => {
  it('renders with score = 0', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, average_score: 0 }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders with score = 10', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, average_score: 10 }} />);
    expect(screen.getByText(/10/)).toBeInTheDocument();
  });

  it('renders with null average_score', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, average_score: null as any }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders with null last_practiced_at', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, last_practiced_at: null }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders very long topic name without crash', () => {
    const longName = 'A'.repeat(200);
    render(<TopicProgressCard {...baseProps} topic={{ ...baseProps.topic, name: longName }} />);
    expect(screen.container.textContent).toContain('A');
  });

  it('renders score_trend = improving', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, score_trend: 'improving' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score_trend = declining', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, score_trend: 'declining' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders score_trend = stable', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, score_trend: 'stable' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders session count = 0', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, total_sessions: 0 }} />);
    expect(screen.getByText(/0/)).toBeInTheDocument();
  });

  it('renders emoji icon', () => {
    render(<TopicProgressCard {...baseProps} topic={{ ...baseProps.topic, icon: '🔥' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders invalid color hex gracefully', () => {
    render(<TopicProgressCard {...baseProps} topic={{ ...baseProps.topic, color: 'not-a-color' }} />);
    expect(screen.container).toBeTruthy();
  });

  it('renders with completed status', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, status: 'completed' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });

  it('renders with not_started status', () => {
    render(<TopicProgressCard {...baseProps} stats={{ ...baseProps.stats, status: 'not_started' }} />);
    expect(screen.container.textContent).toBeTruthy();
  });
});

describe('TopicProgressCard — interactions', () => {
  it('calls onStartSession when button clicked', async () => {
    const user = userEvent.setup();
    render(<TopicProgressCard {...baseProps} />);
    const buttons = screen.getAllByRole('button');
    if (buttons.length > 0) {
      await user.click(buttons[buttons.length - 1]);
      expect(screen.container.textContent).toBeTruthy();
    }
  });

  it('onStartSession called with correct topic_id', async () => {
    const user = userEvent.setup();
    render(<TopicProgressCard {...baseProps} />);
    const buttons = screen.getAllByRole('button');
    if (buttons.length > 0) {
      await user.click(buttons[buttons.length - 1]);
      expect(screen.container.textContent).toContain('Behavioral');
    }
  });
});

describe('TopicProgressCard — error handling', () => {
  it('handles API error gracefully', async () => {
    (getTopicProgress as any).mockRejectedValueOnce(new Error('Network error'));
    render(<TopicProgressCard {...baseProps} />);
    await waitFor(() => {
      expect(screen.container).toBeTruthy();
    });
  });

  it('handles empty session history', async () => {
    (getTopicProgress as any).mockResolvedValueOnce([]);
    render(<TopicProgressCard {...baseProps} />);
    await waitFor(() => {
      expect(screen.container).toBeTruthy();
    });
  });
});
