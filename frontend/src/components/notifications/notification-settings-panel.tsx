import { BellRing, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  requestBrowserPushSubscription,
  useConnectGoogleCalendarMutation,
  useDisconnectGoogleCalendarMutation,
  useGoogleCalendarStatusQuery,
  useNotificationPreferencesQuery,
  useSubscribePushMutation,
  useSyncGoogleCalendarMutation,
  useUnsubscribePushMutation,
  useUpdateGoogleCalendarSettingsMutation,
  useUpdateNotificationPreferencesMutation,
  useWebPushConfigQuery,
} from '../../hooks/use-notifications';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { GoogleCalendarCard } from './google-calendar-card';
import { NotificationPreferencesCard } from './notification-preferences-card';

export function NotificationSettingsPanel() {
  const { data: preferences = [], isLoading: prefsLoading } = useNotificationPreferencesQuery();
  const updatePrefs = useUpdateNotificationPreferencesMutation();

  const { data: pushConfig } = useWebPushConfigQuery();
  const subscribePush = useSubscribePushMutation();
  const unsubscribePush = useUnsubscribePushMutation();
  const [pushMessage, setPushMessage] = useState<string | null>(null);

  const { data: gcalStatus, isLoading: gcalLoading } = useGoogleCalendarStatusQuery();
  const connectGcal = useConnectGoogleCalendarMutation();
  const updateGcal = useUpdateGoogleCalendarSettingsMutation();
  const syncGcal = useSyncGoogleCalendarMutation();
  const disconnectGcal = useDisconnectGoogleCalendarMutation();

  const handleEnableBrowserPush = async () => {
    setPushMessage(null);
    if (!pushConfig?.publicKey) {
      setPushMessage('VAPID public key is not configured on the backend server yet.');
      return;
    }
    try {
      const subPayload = await requestBrowserPushSubscription(pushConfig.publicKey);
      await subscribePush.mutateAsync(subPayload);
      setPushMessage('Browser push notifications enabled on this device.');
    } catch (err) {
      setPushMessage(err instanceof Error ? err.message : 'Failed to enable browser push');
    }
  };

  const handleDisableBrowserPush = async () => {
    setPushMessage(null);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration('/sw.js');
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await unsubscribePush.mutateAsync(sub.endpoint);
          await sub.unsubscribe();
        }
      }
      setPushMessage('Browser push notifications disabled for this browser.');
    } catch (err) {
      setPushMessage(err instanceof Error ? err.message : 'Failed to disable browser push');
    }
  };

  return (
    <div className="space-y-6">
      <NotificationPreferencesCard
        preferences={preferences}
        isLoading={prefsLoading}
        isSaving={updatePrefs.isPending}
        onSave={async (nextPreferences) => {
          await updatePrefs.mutateAsync({ preferences: nextPreferences });
        }}
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-accent" />
              <span>Browser Push Notifications (Web Push API)</span>
            </CardTitle>
            <CardDescription>
              Receive desktop alerts even when TeamForge is in a background browser tab.
            </CardDescription>
          </div>
          <Badge variant={pushConfig && pushConfig.subscriptionCount > 0 ? 'success' : 'default'}>
            {pushConfig?.subscriptionCount ?? 0} device(s) subscribed
          </Badge>
        </CardHeader>

        <CardContent className="space-y-3 text-xs">
          {pushMessage ? (
            <p className="rounded-md border border-border bg-bg-tertiary px-3 py-2 text-text-secondary">
              {pushMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={!pushConfig?.configured || subscribePush.isPending}
              onClick={() => {
                void handleEnableBrowserPush();
              }}
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>
                {pushConfig?.configured
                  ? 'Enable Browser Push'
                  : 'Configure VAPID Keys on Backend to Enable'}
              </span>
            </Button>

            {pushConfig && pushConfig.subscriptionCount > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={unsubscribePush.isPending}
                onClick={() => {
                  void handleDisableBrowserPush();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Disable on This Browser</span>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <GoogleCalendarCard
        status={gcalStatus}
        isLoading={gcalLoading}
        isConnecting={connectGcal.isPending}
        isSyncing={syncGcal.isPending}
        isDisconnecting={disconnectGcal.isPending}
        onConnect={() => connectGcal.mutateAsync()}
        onUpdateSettings={async (input) => {
          await updateGcal.mutateAsync(input);
        }}
        onSyncNow={(input) => syncGcal.mutateAsync(input)}
        onDisconnect={async () => {
          await disconnectGcal.mutateAsync();
        }}
      />
    </div>
  );
}
