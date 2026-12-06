import { useState, type SubmitEvent } from 'react';
import { Hash, Lock } from 'lucide-react';
import { CHANNEL_TYPES, type ChannelDto, type ChannelType } from '../../shared';
import { useCreateChannel } from '../../hooks/use-chat';
import { useMembersQuery } from '../../hooks/use-members';
import { useTeamsQuery } from '../../hooks/use-teams';
import { formatUserName } from '../../utils/format';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface CreateChannelModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (channel: ChannelDto) => void;
}

export function CreateChannelModal({ open, onClose, onCreated }: CreateChannelModalProps) {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [type, setType] = useState<'public' | 'private'>(CHANNEL_TYPES.PUBLIC);
  const [teamId, setTeamId] = useState<string>('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createChannel = useCreateChannel();
  const { data: teams = [] } = useTeamsQuery();
  const { data: membersData } = useMembersQuery('', 1, 100);
  const members = membersData?.items ?? [];

  const resetForm = () => {
    setName('');
    setTopic('');
    setType(CHANNEL_TYPES.PUBLIC);
    setTeamId('');
    setSelectedMemberIds([]);
    setErrorMessage(null);
  };

  const toggleMember = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Channel name must be at least 2 characters');
      return;
    }

    try {
      const channel = await createChannel.mutateAsync({
        name: trimmedName,
        ...(topic.trim() ? { topic: topic.trim() } : {}),
        type,
        teamId: teamId || null,
        ...(type === CHANNEL_TYPES.PRIVATE && selectedMemberIds.length > 0
          ? { memberIds: selectedMemberIds }
          : {}),
      });
      resetForm();
      onCreated?.(channel);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create channel');
    }
  };

  const handleTypeSelect = (nextType: ChannelType) => {
    if (nextType === CHANNEL_TYPES.PUBLIC || nextType === CHANNEL_TYPES.PRIVATE) {
      setType(nextType);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Create a channel"
      description="Channels organize discussions around teams, projects, or topics."
      size="md"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-4"
      >
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-secondary">Visibility</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                handleTypeSelect(CHANNEL_TYPES.PUBLIC);
              }}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                type === CHANNEL_TYPES.PUBLIC
                  ? 'border-accent bg-accent-muted text-text-primary'
                  : 'border-border bg-bg-tertiary text-text-secondary hover:text-text-primary'
              }`}
            >
              <Hash className="h-4 w-4 text-accent" />
              <div>
                <div className="font-medium">Public</div>
                <div className="text-[11px] text-text-muted">Anyone in workspace</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                handleTypeSelect(CHANNEL_TYPES.PRIVATE);
              }}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors ${
                type === CHANNEL_TYPES.PRIVATE
                  ? 'border-accent bg-accent-muted text-text-primary'
                  : 'border-border bg-bg-tertiary text-text-secondary hover:text-text-primary'
              }`}
            >
              <Lock className="h-4 w-4 text-warning" />
              <div>
                <div className="font-medium">Private</div>
                <div className="text-[11px] text-text-muted">Invite-only members</div>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="channel-name-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Channel name
          </label>
          <Input
            id="channel-name-input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
            placeholder="e.g. product-launches"
            required
          />
        </div>

        <div>
          <label
            htmlFor="channel-topic-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Topic (optional)
          </label>
          <Input
            id="channel-topic-input"
            value={topic}
            onChange={(event) => {
              setTopic(event.target.value);
            }}
            placeholder="What is this channel about?"
          />
        </div>

        <div>
          <label
            htmlFor="channel-team-select"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Team scope (optional)
          </label>
          <Select
            id="channel-team-select"
            value={teamId}
            onChange={(event) => {
              setTeamId(event.target.value);
            }}
          >
            <option value="">Workspace-wide</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </Select>
        </div>

        {type === CHANNEL_TYPES.PRIVATE && members.length > 0 ? (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">
              Initial private members
            </label>
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-border bg-bg-tertiary p-2">
              {members.map((member) => {
                const checked = selectedMemberIds.includes(member.id);
                return (
                  <label
                    key={member.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-text-primary hover:bg-bg-elevated"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        toggleMember(member.id);
                      }}
                      className="rounded border-border"
                    />
                    <span className="truncate">{formatUserName(member.user)}</span>
                    <span className="ml-auto text-[11px] text-text-muted">{member.role.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resetForm();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={createChannel.isPending}>
            {createChannel.isPending ? 'Creating...' : 'Create Channel'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
