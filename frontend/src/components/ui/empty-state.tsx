import { type ReactNode } from 'react';
import { Card, CardContent } from './card';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        {icon && <div className="mb-3 text-text-muted">{icon}</div>}
        <h3 className="text-base font-semibold text-text-primary">{title}</h3>
        <p className="mt-1 max-w-md text-xs text-text-secondary">{description}</p>
        {action && <div className="mt-4">{action}</div>}
      </CardContent>
    </Card>
  );
}
