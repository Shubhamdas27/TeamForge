import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';

export interface ModulePlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
}

export function ModulePlaceholderPage({ title, phase, description }: ModulePlaceholderPageProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <Badge variant="info">{phase}</Badge>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-text-secondary">
          Route and navigation shell configured in Phase 0. Implementation follows the schedule in{' '}
          <code className="font-mono text-text-primary">Phases.md</code>.
        </p>
      </CardContent>
    </Card>
  );
}
