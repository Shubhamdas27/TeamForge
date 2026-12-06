import { BookOpen, Calendar, ClipboardCheck, MessageSquare, Target } from 'lucide-react';
import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { type DashboardActivityItemDto, type DashboardActivitySource } from '../../shared';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';

const SOURCE_META: Record<
  DashboardActivitySource,
  { label: string; icon: ReactNode; variant: 'default' | 'info' | 'success' | 'warning' }
> = {
  message: {
    label: 'Chat',
    icon: <MessageSquare className="h-3.5 w-3.5 text-info" />,
    variant: 'info',
  },
  leave: {
    label: 'Leave',
    icon: <Calendar className="h-3.5 w-3.5 text-warning" />,
    variant: 'warning',
  },
  lead: {
    label: 'Leads',
    icon: <Target className="h-3.5 w-3.5 text-success" />,
    variant: 'success',
  },
  kb: {
    label: 'Wiki',
    icon: <BookOpen className="h-3.5 w-3.5 text-accent" />,
    variant: 'default',
  },
  review: {
    label: 'Review',
    icon: <ClipboardCheck className="h-3.5 w-3.5 text-info" />,
    variant: 'info',
  },
};

export interface ActivityFeedProps {
  items: readonly DashboardActivityItemDto[];
}

export function ActivityFeed({ items }: ActivityFeedProps) {
  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <CardHeader>
        <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
          Recent Activity Feed
        </CardTitle>
        <CardDescription className="text-xs">
          Live updates across channels, HR, CRM leads, reviews, and wiki
        </CardDescription>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            No workspace activity recorded in the selected date window.
          </p>
        ) : (
          <ul className="divide-y divide-outline">
            {items.map((item) => {
              const meta = SOURCE_META[item.source];
              return (
                <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                  <Link
                    to={item.href}
                    className="flex items-start justify-between gap-3 rounded-md p-2 transition-colors hover:bg-neutral-50"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-outline bg-neutral-50">
                        {meta.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-text-primary">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-text-secondary">
                          {item.actorName} · {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <span className="text-[10px] text-text-muted">
                        {new Date(item.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
