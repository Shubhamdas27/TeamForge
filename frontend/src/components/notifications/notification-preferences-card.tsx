import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type NotificationPreferenceDto, type NotificationType } from '../../shared';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';

export interface NotificationPreferencesCardProps {
  preferences: readonly NotificationPreferenceDto[];
  isLoading: boolean;
  isSaving: boolean;
  onSave: (preferences: NotificationPreferenceDto[]) => Promise<void>;
}

export function NotificationPreferencesCard({
  preferences,
  isLoading,
  isSaving,
  onSave,
}: NotificationPreferencesCardProps) {
  const [draft, setDraft] = useState<NotificationPreferenceDto[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft([...preferences]);
  }, [preferences]);

  const toggleField = (
    eventType: NotificationType,
    field: 'inAppEnabled' | 'emailEnabled' | 'pushEnabled',
  ) => {
    setSavedNotice(null);
    setDraft((prev) =>
      prev.map((row) => (row.eventType === eventType ? { ...row, [field]: !row[field] } : row)),
    );
  };

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Notification Delivery Matrix</CardTitle>
          <CardDescription>
            Choose which workspace events notify you via In-App bell, Email (Resend + BullMQ), or
            Browser Push.
          </CardDescription>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={isSaving || draft.length === 0}
          onClick={() => {
            void onSave(draft).then(() => {
              setSavedNotice('Notification preferences saved.');
            });
          }}
        >
          <Save className="h-3.5 w-3.5" />
          <span>{isSaving ? 'Saving...' : 'Save Preferences'}</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {savedNotice ? (
          <p className="rounded-md border border-success/40 bg-success/10 px-3 py-2 text-xs text-success">
            {savedNotice}
          </p>
        ) : null}

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-bg-tertiary text-text-secondary">
                  <th className="px-3 py-2 font-medium">Event Type</th>
                  <th className="px-3 py-2 text-center font-medium">In-App</th>
                  <th className="px-3 py-2 text-center font-medium">Email</th>
                  <th className="px-3 py-2 text-center font-medium">Push</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {draft.map((pref) => (
                  <tr key={pref.eventType} className="hover:bg-bg-tertiary/40">
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-text-primary">{pref.label}</p>
                      <p className="text-[11px] text-text-muted">{pref.description}</p>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${pref.label} in-app`}
                        checked={pref.inAppEnabled}
                        onChange={() => {
                          toggleField(pref.eventType, 'inAppEnabled');
                        }}
                        className="h-4 w-4 rounded border-border accent-accent"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${pref.label} email`}
                        checked={pref.emailEnabled}
                        onChange={() => {
                          toggleField(pref.eventType, 'emailEnabled');
                        }}
                        className="h-4 w-4 rounded border-border accent-accent"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${pref.label} push`}
                        checked={pref.pushEnabled}
                        onChange={() => {
                          toggleField(pref.eventType, 'pushEnabled');
                        }}
                        className="h-4 w-4 rounded border-border accent-accent"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
