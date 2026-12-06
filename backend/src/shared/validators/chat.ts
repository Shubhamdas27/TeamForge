import { z } from 'zod';
import { CHANNEL_TYPES } from '../constants/roles.js';

export const attachmentSchema = z.object({
  key: z.string().trim().min(1).max(512),
  name: z.string().trim().min(1).max(255),
  size: z
    .number()
    .int()
    .min(0)
    .max(25 * 1024 * 1024),
  mimeType: z.string().trim().min(1).max(120),
  url: z.string().trim().min(1).max(2048),
});

export const createChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Channel name must be at least 2 characters')
    .max(80, 'Channel name must be at most 80 characters'),
  topic: z.string().trim().max(240).optional(),
  type: z.enum([CHANNEL_TYPES.PUBLIC, CHANNEL_TYPES.PRIVATE]).optional(),
  teamId: z.string().uuid('Invalid team ID').nullable().optional(),
  memberIds: z.array(z.string().uuid('Invalid member ID')).max(100).optional(),
});

export const updateChannelSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    topic: z.string().trim().max(240).nullable().optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const channelIdParamSchema = z.object({
  id: z.string().uuid('Invalid channel ID'),
});

export const addChannelMemberSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
});

export const channelMemberParamsSchema = z.object({
  id: z.string().uuid('Invalid channel ID'),
  memberId: z.string().uuid('Invalid member ID'),
});

export const createDmSchema = z.object({
  memberIds: z
    .array(z.string().uuid('Invalid member ID'))
    .min(1, 'Select at least one workspace member')
    .max(10, 'Group DMs support up to 10 participants'),
  name: z.string().trim().min(2).max(80).optional(),
});

export const listChannelsQuerySchema = z.object({
  teamId: z.string().uuid().optional(),
  includeArchived: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const listMessagesQuerySchema = z.object({
  cursor: z.string().uuid('Invalid cursor ID').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
  threadParentId: z.string().uuid('Invalid thread parent ID').optional(),
});

export const searchMessagesQuerySchema = z.object({
  q: z.string().trim().min(1, 'Search query is required').max(200),
  channelId: z.string().uuid('Invalid channel ID').optional(),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

export const createMessageSchema = z
  .object({
    content: z.string().trim().max(4000).optional(),
    threadParentId: z.string().uuid('Invalid thread parent ID').nullable().optional(),
    attachments: z.array(attachmentSchema).max(10).optional(),
    mentions: z.array(z.string().uuid('Invalid member ID')).max(50).optional(),
  })
  .refine(
    (data) =>
      (data.content !== undefined && data.content.length > 0) ||
      (data.attachments !== undefined && data.attachments.length > 0),
    {
      message: 'Message must contain text or at least one attachment',
    },
  );

export const updateMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message content cannot be empty').max(4000),
  mentions: z.array(z.string().uuid('Invalid member ID')).max(50).optional(),
});

export const messageIdParamSchema = z.object({
  id: z.string().uuid('Invalid message ID'),
});

export const toggleReactionSchema = z.object({
  emoji: z.string().trim().min(1, 'Emoji is required').max(32),
});

export const markChannelReadSchema = z.object({
  lastReadAt: z.string().datetime().optional(),
});

export const presignUploadSchema = z.object({
  channelId: z.string().uuid('Invalid channel ID'),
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

export const localUploadParamsSchema = z.object({
  token: z.string().trim().min(16).max(2048),
});

export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;
export type ChannelIdParam = z.infer<typeof channelIdParamSchema>;
export type AddChannelMemberInput = z.infer<typeof addChannelMemberSchema>;
export type ChannelMemberParams = z.infer<typeof channelMemberParamsSchema>;
export type CreateDmInput = z.infer<typeof createDmSchema>;
export type ListChannelsQuery = z.infer<typeof listChannelsQuerySchema>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;
export type SearchMessagesQuery = z.infer<typeof searchMessagesQuerySchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;
export type MessageIdParam = z.infer<typeof messageIdParamSchema>;
export type ToggleReactionInput = z.infer<typeof toggleReactionSchema>;
export type MarkChannelReadInput = z.infer<typeof markChannelReadSchema>;
export type PresignUploadInput = z.infer<typeof presignUploadSchema>;
export type LocalUploadParams = z.infer<typeof localUploadParamsSchema>;
