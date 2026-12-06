import { useState, type SubmitEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { MemberDetailDto, OnboardingChecklistDto } from '../../shared';
import {
  useAssignOnboardingMutation,
  useCreateOnboardingTemplateMutation,
} from '../../hooks/use-hr-suite';
import { formatUserName } from '../../utils/format';
import { Button, Input, Modal, Select } from '@/components/ui';

interface DraftTemplateItem {
  title: string;
  category: string;
  dueDaysOffset: number;
}

export interface CreateOnboardingTemplateModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateOnboardingTemplateModal({
  open,
  onClose,
}: CreateOnboardingTemplateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<DraftTemplateItem[]>([
    { title: 'Complete workspace profile & avatar', category: 'General', dueDaysOffset: 1 },
    {
      title: 'Set up local dev environment & Git access',
      category: 'Engineering',
      dueDaysOffset: 2,
    },
  ]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createTemplate = useCreateOnboardingTemplateMutation();

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    const cleanItems = items
      .filter((item) => item.title.trim().length >= 2)
      .map((item) => ({
        title: item.title.trim(),
        category: item.category.trim() ? item.category.trim() : null,
        dueDaysOffset: Number.isFinite(item.dueDaysOffset) ? item.dueDaysOffset : 0,
      }));

    if (cleanItems.length === 0) {
      setErrorMessage('Add at least one valid task item');
      return;
    }

    try {
      await createTemplate.mutateAsync({
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        items: cleanItems,
      });
      setTitle('');
      setDescription('');
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create template');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create onboarding template" size="lg">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="template-title-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Template Title
          </label>
          <Input
            id="template-title-input"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
            placeholder="e.g. Engineering New Hire Onboarding"
            required
          />
        </div>

        <div>
          <label
            htmlFor="template-desc-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Description (optional)
          </label>
          <Input
            id="template-desc-input"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
            }}
            placeholder="First-week tasks and accounts checklist"
          />
        </div>

        <div className="space-y-2 rounded-md border border-border p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-text-primary">
            <span>Checklist Tasks ({items.length})</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setItems((prev) => [...prev, { title: '', category: 'General', dueDaysOffset: 3 }]);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </Button>
          </div>

          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-2">
              <Input
                inputSize="sm"
                className="col-span-6"
                placeholder="Task title"
                value={item.title}
                onChange={(event) => {
                  const val = event.target.value;
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, title: val } : row)),
                  );
                }}
              />
              <Input
                inputSize="sm"
                className="col-span-3"
                placeholder="Category"
                value={item.category}
                onChange={(event) => {
                  const val = event.target.value;
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, category: val } : row)),
                  );
                }}
              />
              <Input
                inputSize="sm"
                type="number"
                min="0"
                max="365"
                className="col-span-2"
                title="Due day offset"
                value={item.dueDaysOffset}
                onChange={(event) => {
                  const num = Number(event.target.value);
                  setItems((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, dueDaysOffset: num } : row)),
                  );
                }}
              />
              <button
                type="button"
                aria-label="Remove task"
                onClick={() => {
                  setItems((prev) => prev.filter((_, i) => i !== idx));
                }}
                className="col-span-1 flex justify-center rounded p-1 text-text-muted hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={createTemplate.isPending}>
            {createTemplate.isPending ? 'Saving...' : 'Save Template'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export interface AssignOnboardingModalProps {
  open: boolean;
  onClose: () => void;
  template: OnboardingChecklistDto;
  members: MemberDetailDto[];
}

export function AssignOnboardingModal({
  open,
  onClose,
  template,
  members,
}: AssignOnboardingModalProps) {
  const [memberId, setMemberId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const assignMutation = useAssignOnboardingMutation();
  const effectiveMemberId = memberId || (members[0]?.id ?? '');

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (!effectiveMemberId) {
      setErrorMessage('Select a workspace member');
      return;
    }

    try {
      await assignMutation.mutateAsync({
        templateId: template.id,
        memberId: effectiveMemberId,
        startDate,
      });
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to assign checklist');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Assign "${template.title}"`} size="sm">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-3"
      >
        <div>
          <label
            htmlFor="assign-onboarding-member"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            New Hire / Member
          </label>
          <Select
            id="assign-onboarding-member"
            value={effectiveMemberId}
            onChange={(event) => {
              setMemberId(event.target.value);
            }}
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {formatUserName(m.user)} ({m.user.email})
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label
            htmlFor="assign-onboarding-start"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Start Date
          </label>
          <Input
            id="assign-onboarding-start"
            type="date"
            value={startDate}
            onChange={(event) => {
              setStartDate(event.target.value);
            }}
            required
          />
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={assignMutation.isPending}>
            {assignMutation.isPending ? 'Assigning...' : 'Assign Checklist'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
