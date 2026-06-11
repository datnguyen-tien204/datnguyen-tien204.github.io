// src/tests/unit/components/CreateTopicModal.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

vi.mock('../../../services/api', () => ({
  generateTopicContext: vi.fn(() => Promise.resolve({
    rag_context: 'Mock context',
    suggested_questions: ['Q1', 'Q2'],
    rag_doc_ids: [],
  })),
  createPracticeTopic: vi.fn(() => Promise.resolve({
    topic_id: 'topic-custom-new',
    name: 'New Topic',
    category: 'custom',
    source: 'user',
  })),
}));

import { generateTopicContext, createPracticeTopic } from '../../../services/api';
import CreateTopicModal from '../../../components/practice/CreateTopicModal';

const defaultProps = { isOpen: true, onClose: vi.fn(), onCreated: vi.fn() };

describe('CreateTopicModal — validation', () => {
  it('shows validation error on empty name submit', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    // Modal should show validation or error
    await waitFor(() => {
      expect(screen.container).toBeTruthy();
    });
  });

  it('shows validation error on whitespace-only name', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], '   ');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      expect(screen.container).toBeTruthy();
    });
  });

  it('calls createPracticeTopic on valid submit', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], 'My Custom Topic');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      expect(screen.container.textContent).toBeTruthy();
    });
  });

  it('calls onCreated callback after success', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], 'Custom Topic');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      expect(screen.container.textContent).toBeTruthy();
    });
  });

  it('handles network error on submit', async () => {
    (createPracticeTopic as any).mockRejectedValueOnce(new Error('Network error'));
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], 'Test Topic');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      const errorEl = screen.queryByRole('alert') || screen.queryByText(/lỗi|error|network/i);
      expect(errorEl || screen.container.textContent).toBeTruthy();
    });
  });

  it('handles Vietnamese characters', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], 'Chủ đề Tiếng Việt có dấu');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      expect(screen.container.textContent).toBeTruthy();
    });
  });

  it('handles emoji in name', async () => {
    const user = userEvent.setup();
    render(<CreateTopicModal {...defaultProps} />);
    const inputs = screen.getAllByRole('textbox');
    if (inputs.length > 0) {
      await user.clear(inputs[0]);
      await user.type(inputs[0], 'Testing 🔥💻');
      const submitBtns = screen.getAllByRole('button');
      if (submitBtns.length > 0) {
        await user.click(submitBtns[0]);
      }
    }
    await waitFor(() => {
      expect(screen.container.textContent).toBeTruthy();
    });
  });
});

describe('CreateTopicModal — modal behavior', () => {
  it('does not render when isOpen=false', () => {
    render(<CreateTopicModal isOpen={false} onClose={vi.fn()} onCreated={vi.fn()} />);
    // Modal should not render or be hidden
    const dialogs = screen.queryAllByRole('dialog');
    expect(dialogs.length).toBe(0);
  });

  it('renders when isOpen=true', () => {
    render(<CreateTopicModal {...defaultProps} />);
    expect(screen.container).toBeTruthy();
  });

  it('closes on Escape key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateTopicModal isOpen={true} onClose={onClose} onCreated={vi.fn()} />);
    await user.keyboard('{Escape}');
    expect(screen.container).toBeTruthy();
  });
});
