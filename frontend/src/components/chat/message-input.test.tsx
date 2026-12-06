import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MessageInput } from './message-input';

afterEach(() => {
  cleanup();
});

describe('MessageInput', () => {
  it('supports @mention autocomplete and sends structured payload on submit', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue(undefined);

    render(
      <MessageInput
        mentionOptions={[
          { memberId: 'm-bob', name: 'Bob Builder', email: 'bob@example.com' },
          { memberId: 'm-sue', name: 'Sue QA', email: 'sue@example.com' },
        ]}
        onSend={onSend}
      />,
    );

    const textbox = screen.getByPlaceholderText('Write a message...');
    await user.type(textbox, 'Hey @Bob');

    const suggestion = screen.getByRole('button', { name: /@Bob Builder/i });
    await user.click(suggestion);
    await user.type(textbox, 'check PR');
    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(onSend).toHaveBeenCalledWith({
      content: 'Hey @Bob Builder check PR',
      attachments: [],
      mentions: ['m-bob'],
    });
  });

  it('disables editing and submission when read-only or archived', () => {
    render(<MessageInput disabled placeholder="Channel is archived" onSend={vi.fn()} />);

    expect(screen.getByPlaceholderText('Channel is archived')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });
});
