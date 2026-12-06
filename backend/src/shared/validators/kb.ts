import { z } from 'zod';
import { PAGE_STATUSES } from '../constants/kb.js';

const pageStatusEnum = z.enum([
  PAGE_STATUSES.DRAFT,
  PAGE_STATUSES.IN_REVIEW,
  PAGE_STATUSES.PUBLISHED,
]);

export const kbIdParamSchema = z.object({
  id: z.string().uuid('Invalid record ID'),
});

export const kbPageVersionParamsSchema = z.object({
  id: z.string().uuid('Invalid page ID'),
  versionId: z.string().uuid('Invalid version ID'),
});

export const kbPageCommentParamsSchema = z.object({
  id: z.string().uuid('Invalid page ID'),
  commentId: z.string().uuid('Invalid comment ID'),
});

export const listPagesQuerySchema = z.object({
  teamId: z.string().uuid('Invalid team ID').optional(),
  status: pageStatusEnum.optional(),
  includeDrafts: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val !== 'false'),
});

export const searchPagesQuerySchema = z.object({
  q: z.string().trim().min(1, 'Search query is required').max(200),
  teamId: z.string().uuid('Invalid team ID').optional(),
  status: pageStatusEnum.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createPageSchema = z.object({
  title: z.string().trim().min(2, 'Page title must be at least 2 characters').max(160),
  icon: z.string().trim().max(32).nullable().optional(),
  parentId: z.string().uuid('Invalid parent page ID').nullable().optional(),
  teamId: z.string().uuid('Invalid team ID').nullable().optional(),
  templateId: z.string().uuid('Invalid template ID').optional(),
  contentHtml: z.string().max(250_000).optional(),
  contentMarkdown: z.string().max(150_000).optional(),
  changeSummary: z.string().trim().max(240).optional(),
});

export const updatePageSchema = z
  .object({
    title: z.string().trim().min(2, 'Page title must be at least 2 characters').max(160).optional(),
    icon: z.string().trim().max(32).nullable().optional(),
    parentId: z.string().uuid('Invalid parent page ID').nullable().optional(),
    teamId: z.string().uuid('Invalid team ID').nullable().optional(),
    contentHtml: z.string().max(250_000).optional(),
    contentMarkdown: z.string().max(150_000).optional(),
    changeSummary: z.string().trim().max(240).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const transitionPageStatusSchema = z.object({
  status: pageStatusEnum,
  changeSummary: z.string().trim().max(240).optional(),
});

export const toggleAnnouncementSchema = z.object({
  isPinnedAnnouncement: z.boolean(),
  announcementExpiresAt: z.string().datetime().nullable().optional(),
});

export const pageVersionDiffQuerySchema = z.object({
  compareToVersionId: z.string().uuid('Invalid version ID').optional(),
});

export const createPageCommentSchema = z.object({
  content: z.string().trim().min(1, 'Comment cannot be empty').max(4000),
  parentCommentId: z.string().uuid('Invalid parent comment ID').nullable().optional(),
});

export const createKbTemplateSchema = z.object({
  name: z.string().trim().min(2, 'Template name must be at least 2 characters').max(100),
  description: z.string().trim().max(300).nullable().optional(),
  category: z.string().trim().min(2).max(50).optional(),
  contentHtml: z.string().min(1, 'Template content is required').max(250_000),
  contentMarkdown: z.string().max(150_000).optional(),
});

export const updateKbTemplateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    category: z.string().trim().min(2).max(50).optional(),
    contentHtml: z.string().min(1).max(250_000).optional(),
    contentMarkdown: z.string().max(150_000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const presignKbUploadSchema = z.object({
  pageId: z.string().uuid('Invalid page ID').optional(),
  fileName: z.string().trim().min(1, 'File name is required').max(255),
  mimeType: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-zA-Z0-9.+_-]+\/[a-zA-Z0-9.+_-]+$/, 'Invalid MIME type'),
  size: z
    .number()
    .int()
    .min(1)
    .max(10 * 1024 * 1024, 'File size must be at most 10 MB'),
});

export type KbIdParam = z.infer<typeof kbIdParamSchema>;
export type KbPageVersionParams = z.infer<typeof kbPageVersionParamsSchema>;
export type KbPageCommentParams = z.infer<typeof kbPageCommentParamsSchema>;
export type ListPagesQuery = z.infer<typeof listPagesQuerySchema>;
export type SearchPagesQuery = z.infer<typeof searchPagesQuerySchema>;
export type CreatePageInput = z.infer<typeof createPageSchema>;
export type UpdatePageInput = z.infer<typeof updatePageSchema>;
export type TransitionPageStatusInput = z.infer<typeof transitionPageStatusSchema>;
export type ToggleAnnouncementInput = z.infer<typeof toggleAnnouncementSchema>;
export type PageVersionDiffQuery = z.infer<typeof pageVersionDiffQuerySchema>;
export type CreatePageCommentInput = z.infer<typeof createPageCommentSchema>;
export type CreateKbTemplateInput = z.infer<typeof createKbTemplateSchema>;
export type UpdateKbTemplateInput = z.infer<typeof updateKbTemplateSchema>;
export type PresignKbUploadInput = z.infer<typeof presignKbUploadSchema>;
