import { z } from 'zod';
import { PAY_FREQUENCIES, REVIEW_CYCLE_STATUSES } from '../constants/hr-suite.js';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const payrollMemberParamSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
});

export const payrollLineItemSchema = z.object({
  label: z.string().trim().min(1, 'Line item label is required').max(80),
  amount: z.number().min(0, 'Amount must be non-negative').max(10_000_000),
});

export const upsertPayrollSchema = z.object({
  baseSalary: z.number().min(0, 'Base salary must be non-negative').max(100_000_000),
  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter ISO code')
    .regex(/^[A-Za-z]{3}$/, 'Invalid currency code')
    .optional(),
  payFrequency: z
    .enum([PAY_FREQUENCIES.MONTHLY, PAY_FREQUENCIES.BIWEEKLY, PAY_FREQUENCIES.WEEKLY])
    .optional(),
  allowances: z.array(payrollLineItemSchema).max(20).optional(),
  deductions: z.array(payrollLineItemSchema).max(20).optional(),
  bankLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Bank last 4 digits must be 4 numeric characters')
    .nullable()
    .optional(),
  effectiveDate: z.string().regex(DATE_ONLY_REGEX, 'Effective date must be YYYY-MM-DD'),
  notes: z.string().trim().max(500).nullable().optional(),
});

export const createReviewCycleSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).nullable().optional(),
    startDate: z.string().regex(DATE_ONLY_REGEX, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(DATE_ONLY_REGEX, 'End date must be YYYY-MM-DD'),
    status: z.enum([REVIEW_CYCLE_STATUSES.DRAFT, REVIEW_CYCLE_STATUSES.ACTIVE]).optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const updateReviewCycleSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    startDate: z.string().regex(DATE_ONLY_REGEX, 'Start date must be YYYY-MM-DD').optional(),
    endDate: z.string().regex(DATE_ONLY_REGEX, 'End date must be YYYY-MM-DD').optional(),
    status: z
      .enum([
        REVIEW_CYCLE_STATUSES.DRAFT,
        REVIEW_CYCLE_STATUSES.ACTIVE,
        REVIEW_CYCLE_STATUSES.CLOSED,
      ])
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  })
  .refine((data) => !data.startDate || !data.endDate || data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  });

export const reviewAssignmentEntrySchema = z.object({
  revieweeId: z.string().uuid('Invalid reviewee ID'),
  includeSelf: z.boolean().optional(),
  managerId: z.string().uuid('Invalid manager ID').nullable().optional(),
  peerIds: z.array(z.string().uuid('Invalid peer ID')).max(10).optional(),
});

export const assignReviewsSchema = z.object({
  assignments: z.array(reviewAssignmentEntrySchema).min(1).max(50),
});

export const submitReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  strengths: z.string().trim().min(3, 'Share strengths feedback').max(2000),
  improvements: z.string().trim().min(3, 'Share areas for growth').max(2000),
  summary: z.string().trim().max(2000).nullable().optional(),
});

export const reviewCycleSummaryQuerySchema = z.object({
  revieweeId: z.string().uuid('Invalid reviewee ID').optional(),
});

export const listReviewsQuerySchema = z.object({
  cycleId: z.string().uuid('Invalid cycle ID').optional(),
  role: z.enum(['reviewer', 'reviewee']).optional(),
});

export const onboardingItemInputSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(500).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  dueDaysOffset: z.number().int().min(0).max(365).optional(),
});

export const createOnboardingTemplateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  items: z.array(onboardingItemInputSchema).min(1, 'Include at least one checklist item').max(40),
});

export const updateOnboardingTemplateSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    items: z.array(onboardingItemInputSchema).min(1).max(40).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const assignOnboardingSchema = z.object({
  templateId: z.string().uuid('Invalid template ID'),
  memberId: z.string().uuid('Invalid member ID'),
  startDate: z.string().regex(DATE_ONLY_REGEX, 'Start date must be YYYY-MM-DD').optional(),
});

export const checklistItemParamSchema = z.object({
  itemId: z.string().uuid('Invalid checklist item ID'),
});

export const toggleChecklistItemSchema = z.object({
  isCompleted: z.boolean(),
});

export type PayrollMemberParam = z.infer<typeof payrollMemberParamSchema>;
export type UpsertPayrollInput = z.infer<typeof upsertPayrollSchema>;
export type CreateReviewCycleInput = z.infer<typeof createReviewCycleSchema>;
export type UpdateReviewCycleInput = z.infer<typeof updateReviewCycleSchema>;
export type AssignReviewsInput = z.infer<typeof assignReviewsSchema>;
export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;
export type ReviewCycleSummaryQuery = z.infer<typeof reviewCycleSummaryQuerySchema>;
export type ListReviewsQuery = z.infer<typeof listReviewsQuerySchema>;
export type CreateOnboardingTemplateInput = z.infer<typeof createOnboardingTemplateSchema>;
export type UpdateOnboardingTemplateInput = z.infer<typeof updateOnboardingTemplateSchema>;
export type AssignOnboardingInput = z.infer<typeof assignOnboardingSchema>;
export type ChecklistItemParam = z.infer<typeof checklistItemParamSchema>;
export type ToggleChecklistItemInput = z.infer<typeof toggleChecklistItemSchema>;
