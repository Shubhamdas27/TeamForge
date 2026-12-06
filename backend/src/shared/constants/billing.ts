import { WORKSPACE_PLANS, type WorkspacePlan } from './roles.js';

export const SUBSCRIPTION_STATUSES = {
  ACTIVE: 'active',
  TRIALING: 'trialing',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
  INCOMPLETE: 'incomplete',
} as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[keyof typeof SUBSCRIPTION_STATUSES];

export const BILLING_RESOURCES = {
  MEMBERS: 'members',
  CHANNELS: 'channels',
  LEADS: 'leads',
  PAGES: 'pages',
} as const;

export type BillingResource = (typeof BILLING_RESOURCES)[keyof typeof BILLING_RESOURCES];

export interface DefaultPlanDefinition {
  slug: WorkspacePlan;
  name: string;
  description: string;
  monthlyPriceCents: number;
  maxMembers: number | null;
  maxChannels: number | null;
  maxLeads: number | null;
  maxPages: number | null;
  features: readonly string[];
  sortOrder: number;
}

export const DEFAULT_BILLING_PLANS: readonly DefaultPlanDefinition[] = [
  {
    slug: WORKSPACE_PLANS.FREE,
    name: 'Free',
    description: 'Essential workspace collaboration for small early-stage teams.',
    monthlyPriceCents: 0,
    maxMembers: 5,
    maxChannels: 10,
    maxLeads: 25,
    maxPages: 15,
    features: [
      'Up to 5 workspace members',
      'Up to 10 channels & 90-day chat history',
      'Core HR leave & attendance portal',
      'Up to 25 CRM pipeline leads',
      'Up to 15 knowledge base pages',
    ],
    sortOrder: 0,
  },
  {
    slug: WORKSPACE_PLANS.PRO,
    name: 'Pro',
    description: 'Full suite automation for growing companies.',
    monthlyPriceCents: 2900,
    maxMembers: 50,
    maxChannels: null,
    maxLeads: null,
    maxPages: null,
    features: [
      'Up to 50 workspace members',
      'Unlimited channels, leads & wiki pages',
      'Payroll, 360° reviews & onboarding workflows',
      'Lead scoring automation & CSV import/export',
      'Google Calendar OAuth2 sync & Web Push alerts',
    ],
    sortOrder: 1,
  },
  {
    slug: WORKSPACE_PLANS.ENTERPRISE,
    name: 'Enterprise',
    description: 'Unlimited scale, custom controls & dedicated support.',
    monthlyPriceCents: 9900,
    maxMembers: null,
    maxChannels: null,
    maxLeads: null,
    maxPages: null,
    features: [
      'Unlimited members, teams & channels',
      'Unlimited CRM pipeline, HR & wiki knowledge base',
      'Custom dashboard widget policies',
      'Priority support & custom billing terms',
    ],
    sortOrder: 2,
  },
] as const;
