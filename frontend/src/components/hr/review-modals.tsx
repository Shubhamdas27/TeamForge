import { useState, type SubmitEvent } from 'react';
import { REVIEW_CYCLE_STATUSES, type MemberDetailDto } from '../../shared';
import { useAssignReviewsMutation, useCreateReviewCycleMutation } from '../../hooks/use-hr-suite';
import { formatUserName } from '../../utils/format';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface CreateReviewCycleModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (cycleId: string) => void;
}

export function CreateReviewCycleModal({ open, onClose, onCreated }: CreateReviewCycleModalProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [status, setStatus] = useState<'draft' | 'active'>(REVIEW_CYCLE_STATUSES.ACTIVE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createCycle = useCreateReviewCycleMutation();

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      const created = await createCycle.mutateAsync({
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        startDate,
        endDate,
        status,
      });
      setName('');
      setDescription('');
      onCreated?.(created.id);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create review cycle');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create performance review cycle" size="md">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-3"
      >
        <div>
          <label
            htmlFor="cycle-name-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Cycle Name
          </label>
          <Input
            id="cycle-name-input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
            placeholder="e.g. Q4 2026 Performance Review"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="cycle-start-input"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Start Date
            </label>
            <Input
              id="cycle-start-input"
              type="date"
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value);
              }}
              required
            />
          </div>
          <div>
            <label
              htmlFor="cycle-end-input"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              End Date
            </label>
            <Input
              id="cycle-end-input"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(event) => {
                setEndDate(event.target.value);
              }}
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="cycle-status-select"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Initial Status
          </label>
          <Select
            id="cycle-status-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as 'draft' | 'active');
            }}
          >
            <option value={REVIEW_CYCLE_STATUSES.ACTIVE}>Active (open for submissions)</option>
            <option value={REVIEW_CYCLE_STATUSES.DRAFT}>Draft</option>
          </Select>
        </div>

        <div>
          <label
            htmlFor="cycle-desc-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Description (optional)
          </label>
          <Input
            id="cycle-desc-input"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
            }}
            placeholder="Goals and timeline guidance"
          />
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={createCycle.isPending}>
            {createCycle.isPending ? 'Creating...' : 'Create Cycle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export interface AssignReviewersModalProps {
  open: boolean;
  onClose: () => void;
  cycleId: string;
  members: MemberDetailDto[];
}

export function AssignReviewersModal({
  open,
  onClose,
  cycleId,
  members,
}: AssignReviewersModalProps) {
  const [revieweeId, setRevieweeId] = useState('');
  const [managerId, setManagerId] = useState('');
  const [includeSelf, setIncludeSelf] = useState(true);
  const [peerIds, setPeerIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const assignReviews = useAssignReviewsMutation();
  const effectiveRevieweeId = revieweeId || (members[0]?.id ?? '');
  const otherMembers = members.filter((m) => m.id !== effectiveRevieweeId);

  const togglePeer = (id: string) => {
    setPeerIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (!effectiveRevieweeId) {
      setErrorMessage('Select a reviewee');
      return;
    }

    try {
      await assignReviews.mutateAsync({
        cycleId,
        data: {
          assignments: [
            {
              revieweeId: effectiveRevieweeId,
              includeSelf,
              managerId: managerId || null,
              peerIds,
            },
          ],
        },
      });
      setPeerIds([]);
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to assign reviewers');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign reviewers"
      description="Assign self, manager, and anonymous 360 peer reviewers."
      size="md"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-3"
      >
        <div>
          <label
            htmlFor="assign-reviewee-select"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Reviewee
          </label>
          <Select
            id="assign-reviewee-select"
            value={effectiveRevieweeId}
            onChange={(event) => {
              setRevieweeId(event.target.value);
              setPeerIds([]);
            }}
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {formatUserName(m.user)} ({m.role.name})
              </option>
            ))}
          </Select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
          <input
            type="checkbox"
            checked={includeSelf}
            onChange={(event) => {
              setIncludeSelf(event.target.checked);
            }}
            className="rounded border-border"
          />
          <span>Include self-review assignment</span>
        </label>

        <div>
          <label
            htmlFor="assign-manager-select"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Manager Reviewer (optional)
          </label>
          <Select
            id="assign-manager-select"
            value={managerId}
            onChange={(event) => {
              setManagerId(event.target.value);
            }}
          >
            <option value="">None</option>
            {otherMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {formatUserName(m.user)} ({m.role.name})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">
            Anonymous Peer Reviewers
          </label>
          <div className="max-h-36 space-y-1 overflow-y-auto rounded-md border border-border bg-bg-tertiary p-2">
            {otherMembers.length === 0 ? (
              <p className="py-2 text-center text-xs text-text-muted">
                No other members available.
              </p>
            ) : (
              otherMembers
                .filter((m) => m.id !== managerId)
                .map((m) => (
                  <label
                    key={m.id}
                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-text-primary hover:bg-bg-elevated"
                  >
                    <input
                      type="checkbox"
                      checked={peerIds.includes(m.id)}
                      onChange={() => {
                        togglePeer(m.id);
                      }}
                      className="rounded border-border"
                    />
                    <span>{formatUserName(m.user)}</span>
                  </label>
                ))
            )}
          </div>
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={assignReviews.isPending}>
            {assignReviews.isPending ? 'Assigning...' : 'Assign Reviewers'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
