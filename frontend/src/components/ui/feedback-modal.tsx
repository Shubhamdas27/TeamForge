import { MessageSquarePlus, Star } from 'lucide-react';
import { type SyntheticEvent, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FEEDBACK_CATEGORIES, type FeedbackCategory } from '@/shared';
import { isClerkConfigured } from '@/constants';
import { useSubmitFeedbackMutation } from '@/hooks';
import { cn } from '@/utils';
import { Button } from './button';
import { Modal } from './modal';
import { Select } from './select';

export interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

function AuthenticatedFeedbackForm({ onClose }: { onClose: () => void }) {
  const location = useLocation();
  const submitFeedback = useSubmitFeedbackMutation();
  const [category, setCategory] = useState<FeedbackCategory>(FEEDBACK_CATEGORIES.FEATURE);
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setStatusMessage(null);
    if (message.trim().length < 5) {
      setStatusMessage({
        type: 'error',
        text: 'Please share at least 5 characters of feedback.',
      });
      return;
    }

    try {
      await submitFeedback.mutateAsync({
        category,
        rating,
        message: message.trim(),
        pagePath: location.pathname,
      });
      setMessage('');
      setStatusMessage({
        type: 'success',
        text: 'Thank you! Your feedback has been recorded for our v2 roadmap.',
      });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to send feedback right now.',
      });
    }
  };

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
      className="space-y-4"
    >
      {statusMessage && (
        <p
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={cn(
            'rounded-md border p-2.5 text-xs',
            statusMessage.type === 'error'
              ? 'border-danger/40 bg-danger/10 text-danger'
              : 'border-success/40 bg-success/10 text-success',
          )}
        >
          {statusMessage.text}
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="feedback-category" className="block text-xs font-medium text-text-primary">
          Feedback Type
        </label>
        <Select
          id="feedback-category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value as FeedbackCategory);
          }}
        >
          <option value={FEEDBACK_CATEGORIES.FEATURE}>Feature Request</option>
          <option value={FEEDBACK_CATEGORIES.BUG}>Bug Report</option>
          <option value={FEEDBACK_CATEGORIES.GENERAL}>General Experience</option>
        </Select>
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-text-primary">Rating</span>
        <div className="flex items-center gap-1.5" role="group" aria-label="Experience rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`Rate ${value} out of 5`}
              onClick={() => {
                setRating(value);
              }}
              className={cn(
                'rounded-md border p-1.5 transition-colors',
                rating >= value
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-bg-secondary text-text-muted',
              )}
            >
              <Star className="h-4 w-4 fill-current" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="feedback-message" className="block text-xs font-medium text-text-primary">
          Details
        </label>
        <textarea
          id="feedback-message"
          rows={4}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
          }}
          placeholder="Tell us what works well or what we should build next in v2..."
          className="w-full rounded-md border border-border bg-bg-primary p-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={submitFeedback.isPending}>
          <MessageSquarePlus className="h-3.5 w-3.5" />
          {submitFeedback.isPending ? 'Sending...' : 'Send Feedback'}
        </Button>
      </div>
    </form>
  );
}

export function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const clerkReady = isClerkConfigured();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share Product Feedback"
      description="Help shape the TeamForge v2 roadmap with bug reports and feature ideas."
      size="sm"
    >
      {clerkReady ? (
        <AuthenticatedFeedbackForm onClose={onClose} />
      ) : (
        <div className="space-y-3 text-xs text-text-secondary">
          <p>Sign in with a workspace session to submit feedback directly into the backlog.</p>
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
