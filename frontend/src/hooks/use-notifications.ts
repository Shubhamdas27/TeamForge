import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type GoogleCalendarStatusDto,
  type GoogleCalendarSyncResultDto,
  type NotificationDto,
  type NotificationPreferenceDto,
  type NotificationsListResultDto,
  type RegisterPushSubscriptionInput,
  type SyncGoogleCalendarInput,
  type UpdateGoogleCalendarSettingsInput,
  type UpdateNotificationPreferencesInput,
  type WebPushConfigDto,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const notificationQueryKeys = {
  all: (workspaceId: string | null) => ['notifications', workspaceId] as const,
  list: (workspaceId: string | null, unreadOnly: boolean, page: number) =>
    ['notifications', workspaceId, 'list', unreadOnly ? 'unread' : 'all', page] as const,
  preferences: (workspaceId: string | null) =>
    ['notifications', workspaceId, 'preferences'] as const,
  pushConfig: (workspaceId: string | null) => ['notifications', workspaceId, 'pushConfig'] as const,
  gcalStatus: (workspaceId: string | null) => ['integrations', workspaceId, 'gcalStatus'] as const,
};

export function useNotificationsQuery(
  filters: { unreadOnly?: boolean; page?: number; limit?: number; enabled?: boolean } = {},
) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const unreadOnly = Boolean(filters.unreadOnly);
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (unreadOnly) {
    params.set('unreadOnly', 'true');
  }

  return useQuery<NotificationsListResultDto>({
    queryKey: notificationQueryKeys.list(workspaceId, unreadOnly, page),
    enabled: isReady && (filters.enabled ?? true),
    queryFn: () =>
      request<NotificationsListResultDto>(`/api/v1/notifications?${params.toString()}`),
  });
}

export function useMarkNotificationReadMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<NotificationDto, Error, string>({
    mutationFn: (id) =>
      request<NotificationDto>(`/api/v1/notifications/${id}/read`, {
        method: 'PATCH',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(workspaceId) });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      request<{ markedCount: number }>('/api/v1/notifications/read-all', {
        method: 'PATCH',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all(workspaceId) });
    },
  });
}

export function useNotificationPreferencesQuery(enabled = true) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<NotificationPreferenceDto[]>({
    queryKey: notificationQueryKeys.preferences(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<NotificationPreferenceDto[]>('/api/v1/notifications/preferences'),
  });
}

export function useUpdateNotificationPreferencesMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<NotificationPreferenceDto[], Error, UpdateNotificationPreferencesInput>({
    mutationFn: (payload) =>
      request<NotificationPreferenceDto[]>('/api/v1/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(notificationQueryKeys.preferences(workspaceId), updated);
    },
  });
}

export function useWebPushConfigQuery(enabled = true) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<WebPushConfigDto>({
    queryKey: notificationQueryKeys.pushConfig(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<WebPushConfigDto>('/api/v1/notifications/push/config'),
  });
}

export function useSubscribePushMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<WebPushConfigDto, Error, RegisterPushSubscriptionInput>({
    mutationFn: (payload) =>
      request<WebPushConfigDto>('/api/v1/notifications/push/subscribe', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(notificationQueryKeys.pushConfig(workspaceId), updated);
    },
  });
}

export function useUnsubscribePushMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<WebPushConfigDto, Error, string>({
    mutationFn: (endpoint) =>
      request<WebPushConfigDto>('/api/v1/notifications/push/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(notificationQueryKeys.pushConfig(workspaceId), updated);
    },
  });
}

export function useGoogleCalendarStatusQuery(enabled = true) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<GoogleCalendarStatusDto>({
    queryKey: notificationQueryKeys.gcalStatus(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<GoogleCalendarStatusDto>('/api/v1/integrations/google-calendar/status'),
  });
}

export function useConnectGoogleCalendarMutation() {
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: () => request<{ authUrl: string }>('/api/v1/integrations/google-calendar/connect'),
  });
}

export function useUpdateGoogleCalendarSettingsMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<GoogleCalendarStatusDto, Error, UpdateGoogleCalendarSettingsInput>({
    mutationFn: (payload) =>
      request<GoogleCalendarStatusDto>('/api/v1/integrations/google-calendar/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(notificationQueryKeys.gcalStatus(workspaceId), updated);
    },
  });
}

export function useSyncGoogleCalendarMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<GoogleCalendarSyncResultDto, Error, SyncGoogleCalendarInput>({
    mutationFn: (payload) =>
      request<GoogleCalendarSyncResultDto>('/api/v1/integrations/google-calendar/sync', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: notificationQueryKeys.gcalStatus(workspaceId),
      });
    },
  });
}

export function useDisconnectGoogleCalendarMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      request<GoogleCalendarStatusDto>('/api/v1/integrations/google-calendar', {
        method: 'DELETE',
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(notificationQueryKeys.gcalStatus(workspaceId), updated);
    },
  });
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function requestBrowserPushSubscription(
  publicKey: string,
): Promise<RegisterPushSubscriptionInput> {
  if (
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    throw new Error('Browser push notifications are not supported in this browser');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Browser notification permission was denied');
  }

  const registration = await navigator.serviceWorker.register('/sw.js');
  const existingSub = await registration.pushManager.getSubscription();
  const sub =
    existingSub ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const json = sub.toJSON();
  const p256dh = json.keys?.['p256dh'];
  const auth = json.keys?.['auth'];
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('Failed to retrieve Web Push encryption keys from browser');
  }

  return {
    endpoint: json.endpoint,
    keys: { p256dh, auth },
    userAgent: navigator.userAgent.slice(0, 200),
  };
}
