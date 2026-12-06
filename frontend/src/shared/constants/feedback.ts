export const FEEDBACK_CATEGORIES = {
  BUG: 'bug',
  FEATURE: 'feature',
  GENERAL: 'general',
} as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[keyof typeof FEEDBACK_CATEGORIES];
