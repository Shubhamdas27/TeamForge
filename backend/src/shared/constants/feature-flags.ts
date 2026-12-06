export const FEATURE_FLAGS = {
  ENABLE_CHAT: true,
  ENABLE_HR_PORTAL: true,
  ENABLE_LEADS_CRM: true,
  ENABLE_KNOWLEDGE_BASE: true,
  ENABLE_GOOGLE_CALENDAR_SYNC: true,
  ENABLE_STRIPE_BILLING: true,
} as const;

export type FeatureFlag = keyof typeof FEATURE_FLAGS;
