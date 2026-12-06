import { z } from 'zod';
import { NOTIFICATION_TYPES } from '../constants/notifications.js';

const notificationTypeSchema = z.enum([
  NOTIFICATION_TYPES.CHAT_MENTION,
  NOTIFICATION_TYPES.LEAVE_REQUESTED,
  NOTIFICATION_TYPES.LEAVE_REVIEWED,
  NOTIFICATION_TYPES.REVIEW_ASSIGNED,
  NOTIFICATION_TYPES.ONBOARDING_ASSIGNED,
  NOTIFICATION_TYPES.LEAD_ASSIGNED,
  NOTIFICATION_TYPES.KB_PUBLISHED,
  NOTIFICATION_TYPES.SYSTEM,
]);

export const notificationIdParamSchema = z.object({
  id: z.string().uuid('Invalid notification ID'),
});

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

export const createNotificationSchema = z.object({
  memberId: z.string().uuid('Invalid recipient member ID').optional(),
  type: notificationTypeSchema.default(NOTIFICATION_TYPES.SYSTEM),
  title: z.string().trim().min(1).max(180),
  body: z.string().trim().min(1).max(2000),
  href: z.string().trim().max(255).optional(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

export const notificationPreferenceItemSchema = z.object({
  eventType: notificationTypeSchema,
  inAppEnabled: z.boolean(),
  emailEnabled: z.boolean(),
  pushEnabled: z.boolean(),
});

export const updateNotificationPreferencesSchema = z.object({
  preferences: z.array(notificationPreferenceItemSchema).min(1).max(20),
});

export type UpdateNotificationPreferencesInput = z.infer<
  typeof updateNotificationPreferencesSchema
>;

export const registerPushSubscriptionSchema = z.object({
  endpoint: z.string().url('Invalid Web Push subscription endpoint'),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().max(255).optional(),
});

export type RegisterPushSubscriptionInput = z.infer<typeof registerPushSubscriptionSchema>;

export const unregisterPushSubscriptionSchema = z.object({
  endpoint: z.string().url('Invalid Web Push subscription endpoint'),
});

export const updateGoogleCalendarSettingsSchema = z
  .object({
    calendarId: z.string().trim().min(1).max(120).optional(),
    syncLeaves: z.boolean().optional(),
    syncHolidays: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one calendar setting must be provided',
  });

export type UpdateGoogleCalendarSettingsInput = z.infer<typeof updateGoogleCalendarSettingsSchema>;

export const syncGoogleCalendarSchema = z.object({
  syncLeaves: z.boolean().optional(),
  syncHolidays: z.boolean().optional(),
  calendarId: z.string().trim().min(1).max(120).optional(),
});

export type SyncGoogleCalendarInput = z.infer<typeof syncGoogleCalendarSchema>;
