import { FileText, Sparkles } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { type KbTemplateDto, type PageTreeNodeDto, type TeamSummaryDto } from '../../shared';
import { useCreatePageMutation } from '../../hooks/use-kb';
import { cn } from '../../utils/cn';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface KbCreatePageModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (pageId: string) => void;
  templates: readonly KbTemplateDto[];
  teams: readonly TeamSummaryDto[];
  flatPages: readonly PageTreeNodeDto[];
  initialParentId: string | null;
}

export function KbCreatePageModal({
  open,
  onClose,
  onCreated,
  templates,
  teams,
  flatPages,
  initialParentId,
}: KbCreatePageModalProps) {
  const [title, setTitle] = useState('');
  const [teamId, setTeamId] = useState('');
  const [parentId, setParentId] = useState(initialParentId ?? '');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createPage = useCreatePageMutation();

  const handleClose = () => {
    setTitle('');
    setTeamId('');
    setSelectedTemplateId('');
    setErrorMessage(null);
    onClose();
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      const created = await createPage.mutateAsync({
        title: title.trim(),
        parentId: parentId || initialParentId || null,
        teamId: teamId || null,
        ...(selectedTemplateId ? { templateId: selectedTemplateId } : {}),
      });
      setTitle('');
      setSelectedTemplateId('');
      onCreated(created.id);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create page');
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Create Knowledge Base Page" size="md">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-4 text-xs"
      >
        <div>
          <label className="mb-1 block font-medium text-text-secondary">Page Title *</label>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
            }}
            placeholder="e.g. Incident Response Playbook"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-medium text-text-secondary">Visibility Scope</label>
            <Select
              selectSize="sm"
              aria-label="Page scope"
              value={teamId}
              onChange={(e) => {
                setTeamId(e.target.value);
              }}
            >
              <option value="">Workspace-wide (All members)</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  Team: {team.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block font-medium text-text-secondary">Parent Page</label>
            <Select
              selectSize="sm"
              aria-label="Parent page"
              value={parentId || (initialParentId ?? '')}
              onChange={(e) => {
                setParentId(e.target.value);
              }}
            >
              <option value="">Root level</option>
              {flatPages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-medium text-text-secondary">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>Start from Template</span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setSelectedTemplateId('');
              }}
              className={cn(
                'flex items-start gap-2 rounded-md border p-2.5 text-left transition-colors',
                selectedTemplateId === ''
                  ? 'border-accent bg-accent-muted text-text-primary'
                  : 'border-border bg-bg-tertiary text-text-secondary hover:text-text-primary',
              )}
            >
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div>
                <div className="font-semibold">Blank Page</div>
                <div className="text-[11px] text-text-muted">Start from an empty document</div>
              </div>
            </button>

            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSelectedTemplateId(tpl.id);
                }}
                className={cn(
                  'flex items-start gap-2 rounded-md border p-2.5 text-left transition-colors',
                  selectedTemplateId === tpl.id
                    ? 'border-accent bg-accent-muted text-text-primary'
                    : 'border-border bg-bg-tertiary text-text-secondary hover:text-text-primary',
                )}
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{tpl.name}</div>
                  <div className="line-clamp-2 text-[11px] text-text-muted">
                    {tpl.description ?? tpl.category}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={createPage.isPending}>
            {createPage.isPending ? 'Creating...' : 'Create Page'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
