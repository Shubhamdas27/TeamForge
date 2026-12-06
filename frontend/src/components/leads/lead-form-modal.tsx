import { useState, type SubmitEvent } from 'react';
import {
  CUSTOM_FIELD_TYPES,
  LEAD_SOURCES,
  type CustomFieldDto,
  type CustomFieldValues,
  type LeadSource,
  type MemberDetailDto,
  type PipelineStageDto,
} from '../../shared';
import { useCreateLeadMutation } from '../../hooks/use-leads';
import { formatUserName } from '../../utils/format';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  stages: readonly PipelineStageDto[];
  customFields: readonly CustomFieldDto[];
  members: readonly MemberDetailDto[];
  initialStageId: string | null;
}

export function LeadFormModal({
  open,
  onClose,
  stages,
  customFields,
  members,
  initialStageId,
}: LeadFormModalProps) {
  const defaultStageId =
    initialStageId ?? stages.find((s) => s.isDefault)?.id ?? stages[0]?.id ?? '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState<LeadSource>(LEAD_SOURCES.MANUAL);
  const [estimatedValue, setEstimatedValue] = useState('0');
  const [stageId, setStageId] = useState(defaultStageId);
  const [assigneeId, setAssigneeId] = useState('');
  const [notes, setNotes] = useState('');
  const [customValues, setCustomValues] = useState<CustomFieldValues>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createLead = useCreateLeadMutation();

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    try {
      await createLead.mutateAsync({
        name: name.trim(),
        email: email.trim() ? email.trim() : null,
        phone: phone.trim() ? phone.trim() : null,
        company: company.trim() ? company.trim() : null,
        title: title.trim() ? title.trim() : null,
        source,
        estimatedValue: Number(estimatedValue) || 0,
        stageId: stageId || defaultStageId || undefined,
        assigneeId: assigneeId || null,
        notes: notes.trim() ? notes.trim() : null,
        customFields: customValues,
      });
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setTitle('');
      setEstimatedValue('0');
      setNotes('');
      setCustomValues({});
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create lead');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create New Lead" size="md">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="max-h-[75vh] space-y-3 overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Full Name *
            </label>
            <Input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
              placeholder="Jane Prospect"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              placeholder="jane@acme.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Company</label>
            <Input
              value={company}
              onChange={(event) => {
                setCompany(event.target.value);
              }}
              placeholder="Acme Corp"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Job Title</label>
            <Input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
              }}
              placeholder="VP Operations"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Phone</label>
            <Input
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
              }}
              placeholder="+1 555 010 2020"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Deal Value (USD)
            </label>
            <Input
              type="number"
              min="0"
              step="100"
              value={estimatedValue}
              onChange={(event) => {
                setEstimatedValue(event.target.value);
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Stage</label>
            <Select
              value={stageId || defaultStageId}
              onChange={(event) => {
                setStageId(event.target.value);
              }}
            >
              {stages.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {stage.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Source</label>
            <Select
              value={source}
              onChange={(event) => {
                setSource(event.target.value as LeadSource);
              }}
            >
              {Object.values(LEAD_SOURCES).map((src) => (
                <option key={src} value={src}>
                  {src.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Assignee</label>
          <Select
            value={assigneeId}
            onChange={(event) => {
              setAssigneeId(event.target.value);
            }}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {formatUserName(member.user)}
              </option>
            ))}
          </Select>
        </div>

        {customFields.length > 0 ? (
          <div className="space-y-2 border-t border-border pt-3">
            <h4 className="text-xs font-semibold text-text-primary">Custom Fields</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {customFields.map((field) => {
                const current = customValues[field.key];
                const textVal = current === undefined || current === null ? '' : String(current);
                return (
                  <div key={field.id}>
                    <label className="mb-1 block text-xs font-medium text-text-secondary">
                      {field.name} {field.isRequired ? '*' : ''}
                    </label>
                    {field.fieldType === CUSTOM_FIELD_TYPES.SELECT ? (
                      <Select
                        value={textVal}
                        required={field.isRequired}
                        onChange={(event) => {
                          setCustomValues((prev) => ({
                            ...prev,
                            [field.key]: event.target.value,
                          }));
                        }}
                      >
                        <option value="">Select...</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        type={
                          field.fieldType === CUSTOM_FIELD_TYPES.NUMBER
                            ? 'number'
                            : field.fieldType === CUSTOM_FIELD_TYPES.DATE
                              ? 'date'
                              : field.fieldType === CUSTOM_FIELD_TYPES.URL
                                ? 'url'
                                : 'text'
                        }
                        required={field.isRequired}
                        value={textVal}
                        onChange={(event) => {
                          const raw = event.target.value;
                          setCustomValues((prev) => ({
                            ...prev,
                            [field.key]:
                              field.fieldType === CUSTOM_FIELD_TYPES.NUMBER && raw !== ''
                                ? Number(raw)
                                : raw,
                          }));
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
            }}
            placeholder="Initial qualification context..."
            className="w-full rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
          />
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={createLead.isPending}>
            {createLead.isPending ? 'Creating...' : 'Create Lead'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
