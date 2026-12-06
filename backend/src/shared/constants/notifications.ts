export const NOTIFICATION_TYPES = {
  CHAT_MENTION: 'chat_mention',
  LEAVE_REQUESTED: 'leave_requested',
  LEAVE_REVIEWED: 'leave_reviewed',
  REVIEW_ASSIGNED: 'review_assigned',
  ONBOARDING_ASSIGNED: 'onboarding_assigned',
  LEAD_ASSIGNED: 'lead_assigned',
  KB_PUBLISHED: 'kb_published',
  SYSTEM: 'system',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const ALL_NOTIFICATION_TYPES: readonly NotificationType[] =
  Object.values(NOTIFICATION_TYPES);

export const NOTIFICATION_CHANNELS = {
  IN_APP: 'in_app',
  EMAIL: 'email',
  PUSH: 'push',
} as const;

export type NotificationChannel =
  (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

export interface NotificationEventMetadata {
  type: NotificationType;
  label: string;
  description: string;
  defaultInApp: boolean;
  defaultEmail: boolean;
  defaultPush: boolean;
}

export const NOTIFICATION_EVENT_CATALOG: readonly NotificationEventMetadata[] = [
  {
    type: NOTIFICATION_TYPES.CHAT_MENTION,
    label: 'Chat @Mentions',
    description: 'When a teammate mentions you in a channel or thread message',
    defaultInApp: true,
    defaultEmail: false,
    defaultPush: true,
  },
  {
    type: NOTIFICATION_TYPES.LEAVE_REQUESTED,
    label: 'Leave Requests',
    description: 'When a team member submits a leave request requiring approval',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: true,
  },
  {
    type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
    label: 'Leave Decisions',
    description: 'When your leave request is approved or rejected',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: true,
  },
  {
    type: NOTIFICATION_TYPES.REVIEW_ASSIGNED,
    label: 'Performance Reviews',
    description: 'When a review cycle or peer feedback task is assigned to you',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: true,
  },
  {
    type: NOTIFICATION_TYPES.ONBOARDING_ASSIGNED,
    label: 'Onboarding Checklists',
    description: 'When a new-hire onboarding checklist is assigned to you',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: false,
  },
  {
    type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
    label: 'Lead Assignments',
    description: 'When a sales pipeline lead is assigned to your queue',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: true,
  },
  {
    type: NOTIFICATION_TYPES.KB_PUBLISHED,
    label: 'Knowledge Base Updates',
    description: 'When a wiki announcement or followed page is published',
    defaultInApp: true,
    defaultEmail: false,
    defaultPush: false,
  },
  {
    type: NOTIFICATION_TYPES.SYSTEM,
    label: 'System Announcements',
    description: 'Security, workspace settings, and integration alerts',
    defaultInApp: true,
    defaultEmail: true,
    defaultPush: false,
  },
] as const;
