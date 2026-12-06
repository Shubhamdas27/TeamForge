import { createTeamSchema, type TeamSummaryDto } from '@/shared';
import { type SyntheticEvent, useEffect, useState } from 'react';
import { useCreateTeamMutation } from '@/hooks';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface TeamFormModalProps {
  open: boolean;
  onClose: () => void;
  teams: readonly TeamSummaryDto[];
  defaultParentTeamId?: string | null;
}

export function TeamFormModal({
  open,
  onClose,
  teams,
  defaultParentTeamId = null,
}: TeamFormModalProps) {
  const createTeam = useCreateTeamMutation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentTeamId, setParentTeamId] = useState<string>(defaultParentTeamId ?? '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setParentTeamId(defaultParentTeamId ?? '');
      setErrorMessage(null);
    }
  }, [open, defaultParentTeamId]);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = createTeamSchema.safeParse({
      name,
      description: description.trim() || undefined,
      parentTeamId: parentTeamId || null,
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Invalid team details');
      return;
    }

    try {
      await createTeam.mutateAsync(parsed.data);
      onClose();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create team');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={defaultParentTeamId ? 'Create Sub-Team' : 'Create Team'}
      description="Organize departments, squads, and sub-teams in your workspace hierarchy."
    >
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label htmlFor="team-name" className="text-xs font-medium text-text-secondary">
            Team Name
          </label>
          <Input
            id="team-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            placeholder="Engineering"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="team-parent" className="text-xs font-medium text-text-secondary">
            Parent Team (Optional)
          </label>
          <Select
            id="team-parent"
            value={parentTeamId}
            onChange={(e) => {
              setParentTeamId(e.target.value);
            }}
          >
            <option value="">Top-level team (No parent)</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="team-description" className="text-xs font-medium text-text-secondary">
            Description (Optional)
          </label>
          <Input
            id="team-description"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
            }}
            placeholder="Core platform & product engineers"
          />
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-danger">
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={createTeam.isPending}>
            {createTeam.isPending ? 'Creating...' : 'Create Team'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
