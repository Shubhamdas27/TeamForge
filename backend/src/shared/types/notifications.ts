import type { NotificationType } from '../constants/notifications.js';

export interface NotificationDto {
  id: string;
  workspaceId: string;
  memberId: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string | null;
  payload: Record<string, unknown>;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsListResultDto {
  items: NotificationDto[];
  unreadCount: number;
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface NotificationPreferenceDto {
  eventType: NotificationType;
  label: string;
  description: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
}

export interface WebPushConfigDto {
  configured: boolean;
  publicKey: string | null;
  subscriptionCount: number;
}

export interface GoogleCalendarStatusDto {
  oauthConfigured: boolean;
  connected: boolean;
  googleEmail: string | null;
  calendarId: string;
  syncLeaves: boolean;
  syncHolidays: boolean;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  lastSyncedCount: number;
  tokenExpiresAt: string | null;
}

export interface GoogleCalendarSyncResultDto {
  syncedEvents: number;
  leavesSynced: number;
  holidaysSynced: number;
  mode: 'google_api' | 'ics_preview';
  icsContent: string | null;
  lastSyncedAt: string;
}
