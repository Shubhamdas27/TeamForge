import { Calendar, Download, Link2, RefreshCw, Unlink } from 'lucide-react';
import { useState } from 'react';
import {
  type GoogleCalendarStatusDto,
  type GoogleCalendarSyncResultDto,
  type SyncGoogleCalendarInput,
  type UpdateGoogleCalendarSettingsInput,
} from '../../shared';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';

export interface GoogleCalendarCardProps {
  status: GoogleCalendarStatusDto | undefined;
  isLoading: boolean;
  isConnecting: boolean;
  isSyncing: boolean;
  isDisconnecting: boolean;
  onConnect: () => Promise<{ authUrl: string }>;
  onUpdateSettings: (input: UpdateGoogleCalendarSettingsInput) => Promise<void>;
  onSyncNow: (input: SyncGoogleCalendarInput) => Promise<GoogleCalendarSyncResultDto>;
  onDisconnect: () => Promise<void>;
}

export function GoogleCalendarCard({
  status,
  isLoading,
  isConnecting,
  isSyncing,
  isDisconnecting,
  onConnect,
  onUpdateSettings,
  onSyncNow,
  onDisconnect,
}: GoogleCalendarCardProps) {
  const [syncResult, setSyncResult] = useState<GoogleCalendarSyncResultDto | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConnect = async () => {
    setErrorMsg(null);
    try {
      const { authUrl } = await onConnect();
      window.location.assign(authUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start Google OAuth flow');
    }
  };

  const handleSync = async () => {
    setErrorMsg(null);
    try {
      const result = await onSyncNow({
        syncLeaves: status?.syncLeaves ?? true,
        syncHolidays: status?.syncHolidays ?? true,
      });
      setSyncResult(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to sync calendar events');
    }
  };

  const handleDownloadIcs = () => {
    if (!syncResult?.icsContent) {
      return;
    }
    const blob = new Blob([syncResult.icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'teamforge-calendar.ics';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-accent" />
            <span>Google Calendar Integration</span>
          </CardTitle>
          <CardDescription>
            Sync your approved leaves and workspace holidays to Google Calendar via OAuth2.
          </CardDescription>
        </div>

        <Badge variant={status?.connected ? 'success' : 'default'}>
          {status?.connected ? 'Connected' : 'Disconnected'}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4 text-xs">
        {errorMsg ? (
          <p
            role="alert"
            className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-danger"
          >
            {errorMsg}
          </p>
        ) : null}

        {isLoading ? (
          <p className="text-text-muted">Checking Google Calendar connection...</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg-tertiary px-3.5 py-3">
              <div className="space-y-0.5">
                <p className="font-medium text-text-primary">
                  {status?.connected
                    ? `Connected as ${status.googleEmail ?? 'Google Account'} (${status.calendarId})`
                    : status?.oauthConfigured
                      ? 'Ready to link your Google Calendar account'
                      : 'Google OAuth keys not configured — ICS preview export available'}
                </p>
                {status?.lastSyncedAt ? (
                  <p className="text-[11px] text-text-muted">
                    Last synced {new Date(status.lastSyncedAt).toLocaleString()} ·{' '}
                    {status.lastSyncedCount} event(s)
                  </p>
                ) : null}
                {status?.lastSyncError ? (
                  <p className="text-[11px] text-danger">Last error: {status.lastSyncError}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {status?.connected ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isSyncing}
                      onClick={() => {
                        void handleSync();
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isSyncing ? 'Syncing...' : 'Sync Calendar'}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isDisconnecting}
                      onClick={() => {
                        void onDisconnect();
                      }}
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      <span>Disconnect</span>
                    </Button>
                  </>
                ) : (
                  <>
                    {status?.oauthConfigured ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={isConnecting}
                        onClick={() => {
                          void handleConnect();
                        }}
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        <span>{isConnecting ? 'Redirecting...' : 'Connect Google Calendar'}</span>
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isSyncing}
                      onClick={() => {
                        void handleSync();
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isSyncing ? 'Generating...' : 'Sync / Export ICS'}</span>
                    </Button>
                  </>
                )}
              </div>
            </div>

            {status?.connected ? (
              <div className="flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={status.syncLeaves}
                    onChange={() => {
                      void onUpdateSettings({ syncLeaves: !status.syncLeaves });
                    }}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>Sync my approved leaves</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={status.syncHolidays}
                    onChange={() => {
                      void onUpdateSettings({ syncHolidays: !status.syncHolidays });
                    }}
                    className="h-4 w-4 rounded border-border accent-accent"
                  />
                  <span>Sync workspace holidays</span>
                </label>
              </div>
            ) : null}

            {syncResult ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-success/40 bg-success/10 px-3 py-2 text-success">
                <span>
                  Prepared {syncResult.syncedEvents} event(s) ({syncResult.leavesSynced} leave(s),{' '}
                  {syncResult.holidaysSynced} holiday(s)) via{' '}
                  {syncResult.mode === 'google_api' ? 'Google Calendar API' : 'ICS export'}.
                </span>
                {syncResult.icsContent ? (
                  <Button variant="secondary" size="sm" onClick={handleDownloadIcs}>
                    <Download className="h-3.5 w-3.5" />
                    <span>Download .ics</span>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
