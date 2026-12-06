import { z } from 'zod';
import {
  CUSTOM_FIELD_TYPES,
  LEAD_ACTIVITY_TYPES,
  LEAD_SCORING_FIELDS,
  LEAD_SCORING_OPERATORS,
  LEAD_SORT_FIELDS,
  LEAD_SOURCES,
  LEAD_STAGE_COLORS,
} from '../constants/leads.js';
import { PAGINATION_DEFAULTS } from '../constants/pagination.js';

const leadSourceEnum = z.enum([
  LEAD_SOURCES.MANUAL,
  LEAD_SOURCES.WEBSITE,
  LEAD_SOURCES.REFERRAL,
  LEAD_SOURCES.OUTBOUND,
  LEAD_SOURCES.SOCIAL,
  LEAD_SOURCES.EVENT,
  LEAD_SOURCES.CSV_IMPORT,
  LEAD_SOURCES.OTHER,
]);

const stageColorEnum = z.enum([
  LEAD_STAGE_COLORS.INDIGO,
  LEAD_STAGE_COLORS.BLUE,
  LEAD_STAGE_COLORS.AMBER,
  LEAD_STAGE_COLORS.VIOLET,
  LEAD_STAGE_COLORS.EMERALD,
  LEAD_STAGE_COLORS.ROSE,
  LEAD_STAGE_COLORS.SLATE,
]);

const customFieldTypeEnum = z.enum([
  CUSTOM_FIELD_TYPES.TEXT,
  CUSTOM_FIELD_TYPES.NUMBER,
  CUSTOM_FIELD_TYPES.SELECT,
  CUSTOM_FIELD_TYPES.DATE,
  CUSTOM_FIELD_TYPES.URL,
]);

const scoringOperatorEnum = z.enum([
  LEAD_SCORING_OPERATORS.EXISTS,
  LEAD_SCORING_OPERATORS.EQUALS,
  LEAD_SCORING_OPERATORS.CONTAINS,
  LEAD_SCORING_OPERATORS.GTE,
  LEAD_SCORING_OPERATORS.IN,
]);

const scoringFieldSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .refine(
    (value) =>
      (Object.values(LEAD_SCORING_FIELDS) as string[]).includes(value) ||
      /^custom:[a-z0-9_]+$/.test(value),
    'Scoring field must be a standard lead field or custom:<key>',
  );

const customFieldValuesSchema = z
  .record(z.string().max(60), z.union([z.string().max(500), z.number(), z.boolean(), z.null()]))
  .optional();

export const leadIdParamSchema = z.object({
  id: z.string().uuid('Invalid record ID'),
});

export const createPipelineStageSchema = z.object({
  name: z.string().trim().min(2, 'Stage name must be at least 2 characters').max(60),
  color: stageColorEnum.optional(),
  isWon: z.boolean().optional(),
  isLost: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

export const updatePipelineStageSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    color: stageColorEnum.optional(),
    isWon: z.boolean().optional(),
    isLost: z.boolean().optional(),
    isDefault: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const reorderPipelineStagesSchema = z.object({
  stageIds: z.array(z.string().uuid('Invalid stage ID')).min(1).max(30),
});

export const createCustomFieldSchema = z.object({
  name: z.string().trim().min(2).max(60),
  key: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z][a-z0-9_]*$/, 'Key must be lowercase snake_case starting with a letter')
    .optional(),
  fieldType: customFieldTypeEnum.optional(),
  options: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  isRequired: z.boolean().optional(),
});

export const updateCustomFieldSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    fieldType: customFieldTypeEnum.optional(),
    options: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
    isRequired: z.boolean().optional(),
    position: z.number().int().min(0).max(200).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const createLeadScoringRuleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  field: scoringFieldSchema,
  operator: scoringOperatorEnum,
  value: z.string().trim().max(200).nullable().optional(),
  points: z.number().int().min(-100).max(100),
  isActive: z.boolean().optional(),
});

export const updateLeadScoringRuleSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    field: scoringFieldSchema.optional(),
    operator: scoringOperatorEnum.optional(),
    value: z.string().trim().max(200).nullable().optional(),
    points: z.number().int().min(-100).max(100).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const createLeadSchema = z.object({
  name: z.string().trim().min(2, 'Lead name must be at least 2 characters').max(120),
  email: z.string().trim().email('Invalid email address').max(255).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  title: z.string().trim().max(120).nullable().optional(),
  source: leadSourceEnum.optional(),
  estimatedValue: z.number().min(0).max(1_000_000_000).optional(),
  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter ISO code')
    .regex(/^[A-Za-z]{3}$/, 'Invalid currency code')
    .optional(),
  stageId: z.string().uuid('Invalid stage ID').optional(),
  assigneeId: z.string().uuid('Invalid assignee member ID').nullable().optional(),
  manualScoreOverride: z.number().int().min(0).max(1000).nullable().optional(),
  customFields: customFieldValuesSchema,
  notes: z.string().trim().max(4000).nullable().optional(),
});

export const updateLeadSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email('Invalid email address').max(255).nullable().optional(),
    phone: z.string().trim().max(40).nullable().optional(),
    company: z.string().trim().max(120).nullable().optional(),
    title: z.string().trim().max(120).nullable().optional(),
    source: leadSourceEnum.optional(),
    estimatedValue: z.number().min(0).max(1_000_000_000).optional(),
    currency: z
      .string()
      .trim()
      .length(3, 'Currency must be a 3-letter ISO code')
      .regex(/^[A-Za-z]{3}$/, 'Invalid currency code')
      .optional(),
    assigneeId: z.string().uuid('Invalid assignee member ID').nullable().optional(),
    manualScoreOverride: z.number().int().min(0).max(1000).nullable().optional(),
    customFields: customFieldValuesSchema,
    notes: z.string().trim().max(4000).nullable().optional(),
    lostReason: z.string().trim().max(240).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const moveLeadStageSchema = z.object({
  stageId: z.string().uuid('Invalid stage ID'),
  position: z.number().int().min(0).max(10_000).optional(),
  lostReason: z.string().trim().max(240).nullable().optional(),
});

export const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
  search: z.string().trim().max(120).optional(),
  stageId: z.string().uuid('Invalid stage ID').optional(),
  assigneeId: z.string().uuid('Invalid assignee member ID').optional(),
  source: leadSourceEnum.optional(),
  minScore: z.coerce.number().int().min(0).max(1000).optional(),
  maxScore: z.coerce.number().int().min(0).max(1000).optional(),
  sortBy: z
    .enum([
      LEAD_SORT_FIELDS.UPDATED_AT,
      LEAD_SORT_FIELDS.CREATED_AT,
      LEAD_SORT_FIELDS.SCORE,
      LEAD_SORT_FIELDS.ESTIMATED_VALUE,
      LEAD_SORT_FIELDS.NAME,
    ])
    .default(LEAD_SORT_FIELDS.UPDATED_AT),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const pipelineQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  assigneeId: z.string().uuid('Invalid assignee member ID').optional(),
  source: leadSourceEnum.optional(),
  minScore: z.coerce.number().int().min(0).max(1000).optional(),
});

export const createLeadActivitySchema = z.object({
  type: z.enum([
    LEAD_ACTIVITY_TYPES.NOTE,
    LEAD_ACTIVITY_TYPES.CALL,
    LEAD_ACTIVITY_TYPES.EMAIL,
    LEAD_ACTIVITY_TYPES.MEETING,
  ]),
  content: z.string().trim().min(1, 'Activity note cannot be empty').max(4000),
});

export const importLeadRowSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().max(255).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  company: z.string().trim().max(120).nullable().optional(),
  title: z.string().trim().max(120).nullable().optional(),
  source: leadSourceEnum.optional(),
  estimatedValue: z.number().min(0).max(1_000_000_000).optional(),
  stageName: z.string().trim().max(60).optional(),
  customFields: customFieldValuesSchema,
  notes: z.string().trim().max(4000).nullable().optional(),
});

export const importLeadsCsvSchema = z.object({
  rows: z.array(importLeadRowSchema).min(1, 'Provide at least one row to import').max(500),
  defaultStageId: z.string().uuid('Invalid stage ID').optional(),
  defaultAssigneeId: z.string().uuid('Invalid assignee member ID').nullable().optional(),
});

export type LeadIdParam = z.infer<typeof leadIdParamSchema>;
export type CreatePipelineStageInput = z.infer<typeof createPipelineStageSchema>;
export type UpdatePipelineStageInput = z.infer<typeof updatePipelineStageSchema>;
export type ReorderPipelineStagesInput = z.infer<typeof reorderPipelineStagesSchema>;
export type CreateCustomFieldInput = z.infer<typeof createCustomFieldSchema>;
export type UpdateCustomFieldInput = z.infer<typeof updateCustomFieldSchema>;
export type CreateLeadScoringRuleInput = z.infer<typeof createLeadScoringRuleSchema>;
export type UpdateLeadScoringRuleInput = z.infer<typeof updateLeadScoringRuleSchema>;
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type MoveLeadStageInput = z.infer<typeof moveLeadStageSchema>;
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
export type PipelineQuery = z.infer<typeof pipelineQuerySchema>;
export type CreateLeadActivityInput = z.infer<typeof createLeadActivitySchema>;
export type ImportLeadRowInput = z.infer<typeof importLeadRowSchema>;
export type ImportLeadsCsvInput = z.infer<typeof importLeadsCsvSchema>;
