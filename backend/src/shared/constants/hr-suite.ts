export const PAY_FREQUENCIES = {
  MONTHLY: 'monthly',
  BIWEEKLY: 'biweekly',
  WEEKLY: 'weekly',
} as const;

export type PayFrequency = (typeof PAY_FREQUENCIES)[keyof typeof PAY_FREQUENCIES];

export const REVIEW_CYCLE_STATUSES = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  CLOSED: 'closed',
} as const;

export type ReviewCycleStatus = (typeof REVIEW_CYCLE_STATUSES)[keyof typeof REVIEW_CYCLE_STATUSES];

export const REVIEW_TYPES = {
  SELF: 'self',
  MANAGER: 'manager',
  PEER: 'peer',
} as const;

export type ReviewType = (typeof REVIEW_TYPES)[keyof typeof REVIEW_TYPES];

export const REVIEW_SUBMISSION_STATUSES = {
  PENDING: 'pending',
  SUBMITTED: 'submitted',
} as const;

export type ReviewSubmissionStatus =
  (typeof REVIEW_SUBMISSION_STATUSES)[keyof typeof REVIEW_SUBMISSION_STATUSES];

export const ONBOARDING_STATUSES = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
} as const;

export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[keyof typeof ONBOARDING_STATUSES];
