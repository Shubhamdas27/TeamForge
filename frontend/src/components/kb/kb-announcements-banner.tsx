import { Megaphone, X } from 'lucide-react';
import { useState } from 'react';
import { type AnnouncementDto } from '../../shared';
import { Badge } from '@/components/ui';

export interface KbAnnouncementsBannerProps {
  announcements: readonly AnnouncementDto[];
  onSelectAnnouncement: (pageId: string) => void;
}

export function KbAnnouncementsBanner({
  announcements,
  onSelectAnnouncement,
}: KbAnnouncementsBannerProps) {
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());

  const visible = announcements.filter((a) => !dismissedIds.has(a.id));
  if (visible.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2" aria-label="Pinned announcements">
      {visible.map((item) => (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3.5 py-2.5 text-xs"
        >
          <button
            type="button"
            onClick={() => {
              onSelectAnnouncement(item.id);
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <Megaphone className="h-4 w-4 shrink-0 text-accent" />
            <Badge variant="info">{item.teamName ?? 'Workspace Announcement'}</Badge>
            <span className="truncate font-semibold text-text-primary hover:underline">
              {item.title}
            </span>
            <span className="hidden truncate text-text-secondary md:inline">— {item.excerpt}</span>
          </button>

          <button
            type="button"
            aria-label={`Dismiss announcement ${item.title}`}
            onClick={() => {
              setDismissedIds((prev) => {
                const next = new Set(prev);
                next.add(item.id);
                return next;
              });
            }}
            className="rounded p-1 text-text-muted hover:bg-bg-tertiary hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
