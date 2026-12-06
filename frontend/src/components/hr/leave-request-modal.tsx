import { useState, type SubmitEvent } from 'react';
import type { HolidayDto, LeaveBalanceDto, LeaveTypeDto } from '../../shared';
import { useCreateLeaveRequestMutation } from '../../hooks/use-hr';
import { Button, Input, Modal, Select } from '@/components/ui';
import { countPreviewWorkingDays, formatLeaveDaysLabel } from './hr-utils';

export interface LeaveRequestModalProps {
  open: boolean;
  onClose: () => void;
  leaveTypes: LeaveTypeDto[];
  balances: LeaveBalanceDto[];
  holidays: HolidayDto[];
}

export function LeaveRequestModal({
  open,
  onClose,
  leaveTypes,
  balances,
  holidays,
}: LeaveRequestModalProps) {
  const activeTypes = leaveTypes.filter((lt) => lt.isActive);
  const todayIso = new Date().toISOString().slice(0, 10);

  const [leaveTypeId, setLeaveTypeId] = useState<string>('');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(todayIso);
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [reason, setReason] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createRequest = useCreateLeaveRequestMutation();

  const selectedTypeId = leaveTypeId || (activeTypes[0]?.id ?? '');
  const selectedBalance = balances.find((b) => b.leaveTypeId === selectedTypeId);
  const effectiveEndDate = isHalfDay ? startDate : endDate;
  const previewDays = countPreviewWorkingDays(startDate, effectiveEndDate, holidays, isHalfDay);

  const resetForm = () => {
    setLeaveTypeId('');
    setStartDate(todayIso);
    setEndDate(todayIso);
    setIsHalfDay(false);
    setReason('');
    setErrorMessage(null);
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!selectedTypeId) {
      setErrorMessage('Select a leave type');
      return;
    }
    if (previewDays <= 0) {
      setErrorMessage('Selected range contains zero working business days');
      return;
    }
    if (reason.trim().length < 3) {
      setErrorMessage('Please enter a brief reason (at least 3 characters)');
      return;
    }

    try {
      await createRequest.mutateAsync({
        leaveTypeId: selectedTypeId,
        startDate,
        endDate: effectiveEndDate,
        isHalfDay,
        reason: reason.trim(),
      });
      resetForm();
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to submit leave request');
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Request time off"
      description="Weekends and company-wide holidays are automatically excluded from leave day totals."
      size="md"
    >
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="leave-type-select"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Leave type
          </label>
          <Select
            id="leave-type-select"
            value={selectedTypeId}
            onChange={(event) => {
              setLeaveTypeId(event.target.value);
            }}
          >
            {activeTypes.map((lt) => (
              <option key={lt.id} value={lt.id}>
                {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'})
              </option>
            ))}
          </Select>
          {selectedBalance ? (
            <p className="mt-1 text-[11px] text-text-muted">
              Available balance: {formatLeaveDaysLabel(selectedBalance.remaining)}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="leave-start-date"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Start date
            </label>
            <Input
              id="leave-start-date"
              type="date"
              value={startDate}
              onChange={(event) => {
                const next = event.target.value;
                setStartDate(next);
                if (endDate < next || isHalfDay) {
                  setEndDate(next);
                }
              }}
              required
            />
          </div>

          <div>
            <label
              htmlFor="leave-end-date"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              End date
            </label>
            <Input
              id="leave-end-date"
              type="date"
              value={effectiveEndDate}
              min={startDate}
              disabled={isHalfDay}
              onChange={(event) => {
                setEndDate(event.target.value);
              }}
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-text-primary">
            <input
              type="checkbox"
              checked={isHalfDay}
              onChange={(event) => {
                const checked = event.target.checked;
                setIsHalfDay(checked);
                if (checked) {
                  setEndDate(startDate);
                }
              }}
              className="rounded border-border"
            />
            <span>Half-day request (0.5 day)</span>
          </label>
          <span className="font-semibold text-accent">
            Counted: {formatLeaveDaysLabel(previewDays)}
          </span>
        </div>

        <div>
          <label
            htmlFor="leave-reason-input"
            className="mb-1 block text-xs font-medium text-text-secondary"
          >
            Reason / handoff note
          </label>
          <textarea
            id="leave-reason-input"
            rows={3}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
            placeholder="Share dates coverage or context for your manager..."
            className="w-full rounded-md border border-border bg-bg-tertiary px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
            required
          />
        </div>

        {errorMessage ? (
          <p className="text-xs text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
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
          <Button type="submit" size="sm" disabled={createRequest.isPending}>
            {createRequest.isPending ? 'Submitting...' : 'Submit Request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
