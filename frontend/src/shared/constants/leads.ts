export const LEAD_SOURCES = {
  MANUAL: 'manual',
  WEBSITE: 'website',
  REFERRAL: 'referral',
  OUTBOUND: 'outbound',
  SOCIAL: 'social',
  EVENT: 'event',
  CSV_IMPORT: 'csv_import',
  OTHER: 'other',
} as const;

export type LeadSource = (typeof LEAD_SOURCES)[keyof typeof LEAD_SOURCES];

export const LEAD_ACTIVITY_TYPES = {
  CREATED: 'created',
  STAGE_CHANGED: 'stage_changed',
  ASSIGNED: 'assigned',
  NOTE: 'note',
  CALL: 'call',
  EMAIL: 'email',
  MEETING: 'meeting',
  SCORE_UPDATED: 'score_updated',
  FIELD_UPDATED: 'field_updated',
  IMPORTED: 'imported',
} as const;

export type LeadActivityType = (typeof LEAD_ACTIVITY_TYPES)[keyof typeof LEAD_ACTIVITY_TYPES];

export const MANUAL_LEAD_ACTIVITY_TYPES = [
  LEAD_ACTIVITY_TYPES.NOTE,
  LEAD_ACTIVITY_TYPES.CALL,
  LEAD_ACTIVITY_TYPES.EMAIL,
  LEAD_ACTIVITY_TYPES.MEETING,
] as const;

export const CUSTOM_FIELD_TYPES = {
  TEXT: 'text',
  NUMBER: 'number',
  SELECT: 'select',
  DATE: 'date',
  URL: 'url',
} as const;

export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[keyof typeof CUSTOM_FIELD_TYPES];

export const LEAD_SCORING_FIELDS = {
  SOURCE: 'source',
  COMPANY: 'company',
  EMAIL: 'email',
  PHONE: 'phone',
  TITLE: 'title',
  ESTIMATED_VALUE: 'estimatedValue',
  ACTIVITY_COUNT: 'activityCount',
} as const;

export type LeadScoringField = (typeof LEAD_SCORING_FIELDS)[keyof typeof LEAD_SCORING_FIELDS];

export const LEAD_SCORING_OPERATORS = {
  EXISTS: 'exists',
  EQUALS: 'equals',
  CONTAINS: 'contains',
  GTE: 'gte',
  IN: 'in',
} as const;

export type LeadScoringOperator =
  (typeof LEAD_SCORING_OPERATORS)[keyof typeof LEAD_SCORING_OPERATORS];

export const LEAD_STAGE_COLORS = {
  INDIGO: 'indigo',
  BLUE: 'blue',
  AMBER: 'amber',
  VIOLET: 'violet',
  EMERALD: 'emerald',
  ROSE: 'rose',
  SLATE: 'slate',
} as const;

export type LeadStageColor = (typeof LEAD_STAGE_COLORS)[keyof typeof LEAD_STAGE_COLORS];

export const LEAD_SORT_FIELDS = {
  UPDATED_AT: 'updatedAt',
  CREATED_AT: 'createdAt',
  SCORE: 'score',
  ESTIMATED_VALUE: 'estimatedValue',
  NAME: 'name',
} as const;

export type LeadSortField = (typeof LEAD_SORT_FIELDS)[keyof typeof LEAD_SORT_FIELDS];

export const DEFAULT_PIPELINE_STAGES: ReadonlyArray<{
  name: string;
  slug: string;
  color: LeadStageColor;
  position: number;
  isDefault: boolean;
  isWon: boolean;
  isLost: boolean;
}> = [
  {
    name: 'New',
    slug: 'new',
    color: LEAD_STAGE_COLORS.INDIGO,
    position: 0,
    isDefault: true,
    isWon: false,
    isLost: false,
  },
  {
    name: 'Contacted',
    slug: 'contacted',
    color: LEAD_STAGE_COLORS.BLUE,
    position: 1,
    isDefault: false,
    isWon: false,
    isLost: false,
  },
  {
    name: 'Qualified',
    slug: 'qualified',
    color: LEAD_STAGE_COLORS.AMBER,
    position: 2,
    isDefault: false,
    isWon: false,
    isLost: false,
  },
  {
    name: 'Proposal',
    slug: 'proposal',
    color: LEAD_STAGE_COLORS.VIOLET,
    position: 3,
    isDefault: false,
    isWon: false,
    isLost: false,
  },
  {
    name: 'Won',
    slug: 'won',
    color: LEAD_STAGE_COLORS.EMERALD,
    position: 4,
    isDefault: false,
    isWon: true,
    isLost: false,
  },
  {
    name: 'Lost',
    slug: 'lost',
    color: LEAD_STAGE_COLORS.ROSE,
    position: 5,
    isDefault: false,
    isWon: false,
    isLost: true,
  },
];

export const DEFAULT_LEAD_SCORING_RULES: ReadonlyArray<{
  name: string;
  field: LeadScoringField;
  operator: LeadScoringOperator;
  value: string | null;
  points: number;
}> = [
  {
    name: 'Work email provided',
    field: LEAD_SCORING_FIELDS.EMAIL,
    operator: LEAD_SCORING_OPERATORS.EXISTS,
    value: null,
    points: 15,
  },
  {
    name: 'Company name provided',
    field: LEAD_SCORING_FIELDS.COMPANY,
    operator: LEAD_SCORING_OPERATORS.EXISTS,
    value: null,
    points: 10,
  },
  {
    name: 'Estimated deal value >= 5,000',
    field: LEAD_SCORING_FIELDS.ESTIMATED_VALUE,
    operator: LEAD_SCORING_OPERATORS.GTE,
    value: '5000',
    points: 25,
  },
  {
    name: 'Inbound referral or website source',
    field: LEAD_SCORING_FIELDS.SOURCE,
    operator: LEAD_SCORING_OPERATORS.IN,
    value: 'referral,website',
    points: 20,
  },
  {
    name: 'Active engagement (2+ logged interactions)',
    field: LEAD_SCORING_FIELDS.ACTIVITY_COUNT,
    operator: LEAD_SCORING_OPERATORS.GTE,
    value: '2',
    points: 15,
  },
];
