import { useState, type SubmitEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { LeaveTypeDto } from '../../shared';
import {
  useAdjustLeaveBalanceMutation,
  useCreateLeaveTypeMutation,
  useDeleteLeaveTypeMutation,
  useUpdateLeaveTypeMutation,
} from '../../hooks/use-hr';
import { useMembersQuery } from '../../hooks/use-members';
import { formatUserName } from '../../utils/format';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/ui';

export interface LeaveTypesSettingsPanelProps {
  leaveTypes: LeaveTypeDto[];
}

export function LeaveTypesSettingsPanel({ leaveTypes }: LeaveTypesSettingsPanelProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [defaultAllocation, setDefaultAllocation] = useState('12');
  const [isPaid, setIsPaid] = useState(true);
  const [typeError, setTypeError] = useState<string | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [allocatedDays, setAllocatedDays] = useState('18');
  const [balanceMessage, setBalanceMessage] = useState<string | null>(null);

  const { data: membersData } = useMembersQuery('', 1, 100);
  const members = membersData?.items ?? [];

  const createType = useCreateLeaveTypeMutation();
  const updateType = useUpdateLeaveTypeMutation();
  const deleteType = useDeleteLeaveTypeMutation();
  const adjustBalance = useAdjustLeaveBalanceMutation();

  const handleCreateType = async (event: SubmitEvent) => {
    event.preventDefault();
    setTypeError(null);
    const parsedDays = Number(defaultAllocation);
    if (Number.isNaN(parsedDays) || parsedDays < 0) {
      setTypeError('Default allocation must be 0 or higher');
      return;
    }

    try {
      await createType.mutateAsync({
        name: name.trim(),
        code: code.trim().toUpperCase(),
        defaultAllocation: parsedDays,
        isPaid,
      });
      setName('');
      setCode('');
      setDefaultAllocation('12');
    } catch (err) {
      setTypeError(err instanceof Error ? err.message : 'Failed to create leave type');
    }
  };

  const handleAdjustBalance = async (event: SubmitEvent) => {
    event.preventDefault();
    setBalanceMessage(null);
    const memberId = selectedMemberId || (members[0]?.id ?? '');
    const leaveTypeId = selectedTypeId || (leaveTypes[0]?.id ?? '');
    if (!memberId || !leaveTypeId) {
      setBalanceMessage('Select a member and leave type');
      return;
    }

    try {
      await adjustBalance.mutateAsync({
        memberId,
        leaveTypeId,
        year: new Date().getUTCFullYear(),
        allocated: Number(allocatedDays),
      });
      setBalanceMessage('Annual allocation updated cleanly.');
    } catch (err) {
      setBalanceMessage(err instanceof Error ? err.message : 'Failed to adjust allocation');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Workspace Leave Policies</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            {leaveTypes.map((lt) => (
              <div
                key={lt.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text-primary">{lt.name}</span>
                    <span className="rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] text-text-muted">
                      {lt.code}
                    </span>
                    <Badge variant={lt.isPaid ? 'success' : 'default'}>
                      {lt.isPaid ? 'Paid' : 'Unpaid'}
                    </Badge>
                    {!lt.isActive ? <Badge variant="warning">Inactive</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    Default: {lt.defaultAllocation} days/year
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      updateType.mutate({ id: lt.id, data: { isActive: !lt.isActive } });
                    }}
                  >
                    {lt.isActive ? 'Disable' : 'Enable'}
                  </Button>
                  <button
                    type="button"
                    aria-label={`Delete ${lt.name}`}
                    onClick={() => {
                      deleteType.mutate(lt.id);
                    }}
                    className="rounded p-1 text-text-muted hover:bg-danger/15 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              void handleCreateType(event);
            }}
            className="space-y-2.5 border-t border-border pt-3"
          >
            <div className="text-xs font-semibold text-text-primary">Add custom leave type</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Input
                inputSize="sm"
                placeholder="Name (e.g. Parental)"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                }}
                required
              />
              <Input
                inputSize="sm"
                placeholder="Code (e.g. PARENTAL)"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                }}
                required
              />
              <Input
                inputSize="sm"
                type="number"
                min="0"
                max="365"
                step="0.5"
                placeholder="Days"
                value={defaultAllocation}
                onChange={(event) => {
                  setDefaultAllocation(event.target.value);
                }}
                required
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-text-secondary">
                <input
                  type="checkbox"
                  checked={isPaid}
                  onChange={(event) => {
                    setIsPaid(event.target.checked);
                  }}
                  className="rounded border-border"
                />
                <span>Paid leave policy</span>
              </label>

              <Button type="submit" size="sm" disabled={createType.isPending}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Type</span>
              </Button>
            </div>
            {typeError ? <p className="text-xs text-danger">{typeError}</p> : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Adjust Member Annual Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(event) => {
              void handleAdjustBalance(event);
            }}
            className="space-y-3"
          >
            <div>
              <label
                htmlFor="balance-member-select"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Workspace member
              </label>
              <Select
                id="balance-member-select"
                value={selectedMemberId || (members[0]?.id ?? '')}
                onChange={(event) => {
                  setSelectedMemberId(event.target.value);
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
                htmlFor="balance-type-select"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Leave type
              </label>
              <Select
                id="balance-type-select"
                value={selectedTypeId || (leaveTypes[0]?.id ?? '')}
                onChange={(event) => {
                  setSelectedTypeId(event.target.value);
                }}
              >
                {leaveTypes.map((lt) => (
                  <option key={lt.id} value={lt.id}>
                    {lt.name} ({lt.code})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label
                htmlFor="balance-allocated-input"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Allocated days ({new Date().getUTCFullYear()})
              </label>
              <Input
                id="balance-allocated-input"
                type="number"
                min="0"
                max="365"
                step="0.5"
                value={allocatedDays}
                onChange={(event) => {
                  setAllocatedDays(event.target.value);
                }}
                required
              />
            </div>

            {balanceMessage ? (
              <p className="text-xs text-text-secondary">{balanceMessage}</p>
            ) : null}

            <Button type="submit" size="sm" disabled={adjustBalance.isPending}>
              {adjustBalance.isPending ? 'Saving...' : 'Update Allocation'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
