import { useState, type SubmitEvent } from 'react';
import type { ChannelDto } from '../../shared';
import { useCreateDirectMessage } from '../../hooks/use-chat';
import { useCurrentMemberQuery, useMembersQuery } from '../../hooks/use-members';
import { useChatStore } from '../../stores/chat-store';
import { useWorkspaceStore } from '../../stores/workspace-store';
import { formatUserName } from '../../utils/format';
import { Avatar, Button, Input, Modal } from '@/components/ui';

export interface CreateDmModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (channel: ChannelDto) => void;
}

export function CreateDmModal({ open, onClose, onCreated }: CreateDmModalProps) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const { data: currentMember } = useCurrentMemberQuery();
  const currentMemberId = currentMember?.member.id ?? null;
  const onlineByWorkspace = useChatStore((state) => state.onlineMemberIdsByWorkspace);
  const onlineIds = activeWorkspaceId ? (onlineByWorkspace[activeWorkspaceId] ?? []) : [];

  const { data: membersData } = useMembersQuery('', 1, 100);
  const createDm = useCreateDirectMessage();

  const availableMembers = (membersData?.items ?? []).filter((m) => {
    if (m.id === currentMemberId) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) {
      return true;
    }
    const fullName = formatUserName(m.user).toLowerCase();
    return fullName.includes(q) || m.user.email.toLowerCase().includes(q);
  });

  const resetAndClose = () => {
    setSearch('');
    setSelectedIds([]);
    setErrorMessage(null);
    onClose();
  };

  const toggleMember = (memberId: string) => {
    setSelectedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (selectedIds.length === 0) {
      setErrorMessage('Select at least one member');
      return;
    }

    try {
      const dm = await createDm.mutateAsync({ memberIds: selectedIds });
      resetAndClose();
      onCreated?.(dm);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to start conversation');
    }
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="New direct message"
      description="Select one colleague for a 1:1 DM or multiple for a group conversation."
      size="md"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-3"
      >
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
          placeholder="Filter workspace members..."
          aria-label="Filter members"
        />

        <div className="max-h-60 space-y-1 overflow-y-auto rounded-md border border-border bg-bg-tertiary p-2">
          {availableMembers.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">No matching members found.</p>
          ) : (
            availableMembers.map((member) => {
              const name = formatUserName(member.user);
              const selected = selectedIds.includes(member.id);
              const isOnline = onlineIds.includes(member.id);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    toggleMember(member.id);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-accent-muted text-text-primary'
                      : 'text-text-secondary hover:bg-bg-elevated hover:text-text-primary'
                  }`}
                >
                  <Avatar name={name} src={member.user.avatarUrl} size="sm" online={isOnline} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-text-primary">{name}</div>
                    <div className="truncate text-[11px] text-text-muted">{member.user.email}</div>
                  </div>
                  <span className="text-[11px] text-text-muted">{member.role.name}</span>
                </button>
              );
            })
          )}
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-text-muted">
            {selectedIds.length} member{selectedIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={resetAndClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={createDm.isPending || selectedIds.length === 0}
            >
              {createDm.isPending ? 'Opening...' : 'Start Chat'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
