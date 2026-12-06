import { useAuth } from '@clerk/react';
import { createWorkspaceSchema } from '@/shared';
import { type SyntheticEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from '@/components/ui';
import { useCreateWorkspaceMutation } from '@/hooks';

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function CreateWorkspacePage() {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const createWorkspace = useCreateWorkspaceMutation(getToken);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [timezone, setTimezone] = useState('UTC');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleNameChange = (nextName: string): void => {
    setName(nextName);
    if (!slugTouched) {
      setSlug(toSlug(nextName));
    }
  };

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = createWorkspaceSchema.safeParse({ name, slug, timezone });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMessage(firstIssue?.message ?? 'Please check the workspace details');
      return;
    }

    try {
      await createWorkspace.mutateAsync(parsed.data);
      void navigate('/dashboard');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create workspace');
    }
  };

  return (
    <div className="mx-auto max-w-lg py-8">
      <Card>
        <CardHeader>
          <CardTitle>Create a Workspace</CardTitle>
          <CardDescription>
            Every workspace has isolated data, default roles, and a root team.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="workspace-name" className="text-xs font-medium text-text-secondary">
                Workspace Name
              </label>
              <Input
                id="workspace-name"
                value={name}
                onChange={(e) => {
                  handleNameChange(e.target.value);
                }}
                placeholder="Acme Corporation"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="workspace-slug" className="text-xs font-medium text-text-secondary">
                URL Slug
              </label>
              <Input
                id="workspace-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="acme-corp"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="workspace-tz" className="text-xs font-medium text-text-secondary">
                Timezone
              </label>
              <Input
                id="workspace-tz"
                value={timezone}
                onChange={(e) => {
                  setTimezone(e.target.value);
                }}
                placeholder="UTC"
              />
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-danger">
                {errorMessage}
              </p>
            )}

            <Button type="submit" disabled={createWorkspace.isPending} className="w-full">
              {createWorkspace.isPending ? 'Creating workspace...' : 'Create Workspace'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
