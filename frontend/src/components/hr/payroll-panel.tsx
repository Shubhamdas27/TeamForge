import { useState, type SubmitEvent } from 'react';
import { DollarSign, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import {
  PAY_FREQUENCIES,
  type MemberDetailDto,
  type PayFrequency,
  type PayrollDto,
  type PayrollLineItemDto,
} from '../../shared';
import { useUpsertPayrollMutation } from '../../hooks/use-hr-suite';
import { formatUserName } from '../../utils/format';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  Select,
  Skeleton,
} from '@/components/ui';
import { computeNetPayPreview, formatCurrencyAmount } from './hr-suite-utils';

export interface PayrollPanelProps {
  myPayroll: PayrollDto | null | undefined;
  isMyPayrollLoading: boolean;
  workspacePayrolls: PayrollDto[];
  workspaceMembers: MemberDetailDto[];
  canManageHr: boolean;
}

export function PayrollPanel({
  myPayroll,
  isMyPayrollLoading,
  workspacePayrolls,
  workspaceMembers,
  canManageHr,
}: PayrollPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [targetMemberId, setTargetMemberId] = useState('');
  const [baseSalary, setBaseSalary] = useState('5000');
  const [currency, setCurrency] = useState('USD');
  const [payFrequency, setPayFrequency] = useState<PayFrequency>(PAY_FREQUENCIES.MONTHLY);
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [bankLast4, setBankLast4] = useState('');
  const [notes, setNotes] = useState('');
  const [allowances, setAllowances] = useState<PayrollLineItemDto[]>([]);
  const [deductions, setDeductions] = useState<PayrollLineItemDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const upsertPayroll = useUpsertPayrollMutation();

  const openEditorForMember = (memberId: string, existing?: PayrollDto) => {
    setTargetMemberId(memberId);
    setBaseSalary(String(existing?.baseSalary ?? 5000));
    setCurrency(existing?.currency ?? 'USD');
    setPayFrequency(existing?.payFrequency ?? PAY_FREQUENCIES.MONTHLY);
    setEffectiveDate(existing?.effectiveDate ?? new Date().toISOString().slice(0, 10));
    setBankLast4(existing?.bankLast4 ?? '');
    setNotes(existing?.notes ?? '');
    setAllowances(existing?.allowances ?? []);
    setDeductions(existing?.deductions ?? []);
    setErrorMessage(null);
    setModalOpen(true);
  };

  const handleSave = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    const chosenMemberId = targetMemberId || (workspaceMembers[0]?.id ?? '');
    if (!chosenMemberId) {
      setErrorMessage('Select a workspace member');
      return;
    }

    const cleanAllowances = allowances.filter((a) => a.label.trim().length > 0);
    const cleanDeductions = deductions.filter((d) => d.label.trim().length > 0);

    try {
      await upsertPayroll.mutateAsync({
        memberId: chosenMemberId,
        data: {
          baseSalary: Number(baseSalary),
          currency: currency.trim().toUpperCase() || 'USD',
          payFrequency,
          allowances: cleanAllowances,
          deductions: cleanDeductions,
          bankLast4: bankLast4.trim() ? bankLast4.trim() : null,
          effectiveDate,
          notes: notes.trim() ? notes.trim() : null,
        },
      });
      setModalOpen(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save payroll details');
    }
  };

  const netPreview = computeNetPayPreview(Number(baseSalary) || 0, allowances, deductions);
  const payrollByMemberId = new Map(workspacePayrolls.map((p) => [p.memberId, p]));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-accent" />
            <CardTitle className="text-sm">My Compensation Summary (Read-Only)</CardTitle>
          </div>
          {myPayroll ? <Badge variant="info">{myPayroll.payFrequency}</Badge> : null}
        </CardHeader>

        <CardContent>
          {isMyPayrollLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : !myPayroll ? (
            <p className="py-6 text-center text-xs text-text-muted">
              No compensation record has been published for your profile yet.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-md border border-border bg-bg-tertiary p-3">
                  <div className="text-[11px] text-text-muted">Base Salary</div>
                  <div className="mt-1 text-lg font-bold text-text-primary">
                    {formatCurrencyAmount(myPayroll.baseSalary, myPayroll.currency)}
                  </div>
                </div>
                <div className="rounded-md border border-border bg-bg-tertiary p-3">
                  <div className="text-[11px] text-text-muted">Net Take-Home Pay</div>
                  <div className="mt-1 text-lg font-bold text-success">
                    {formatCurrencyAmount(myPayroll.netPay, myPayroll.currency)}
                  </div>
                </div>
                <div className="rounded-md border border-border bg-bg-tertiary p-3">
                  <div className="text-[11px] text-text-muted">Effective Date & Bank</div>
                  <div className="mt-1 text-sm font-semibold text-text-primary">
                    {myPayroll.effectiveDate}
                  </div>
                  <div className="text-[11px] text-text-muted">
                    {myPayroll.bankLast4
                      ? `Account •••• ${myPayroll.bankLast4}`
                      : 'Bank info hidden'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-md border border-border p-3 text-xs">
                  <div className="mb-2 font-semibold text-text-primary">Allowances</div>
                  {myPayroll.allowances.length === 0 ? (
                    <p className="text-text-muted">None</p>
                  ) : (
                    <ul className="space-y-1">
                      {myPayroll.allowances.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-text-secondary">
                          <span>{item.label}</span>
                          <span className="font-medium text-success">
                            +{formatCurrencyAmount(item.amount, myPayroll.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-md border border-border p-3 text-xs">
                  <div className="mb-2 font-semibold text-text-primary">Deductions</div>
                  {myPayroll.deductions.length === 0 ? (
                    <p className="text-text-muted">None</p>
                  ) : (
                    <ul className="space-y-1">
                      {myPayroll.deductions.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-text-secondary">
                          <span>{item.label}</span>
                          <span className="font-medium text-danger">
                            -{formatCurrencyAmount(item.amount, myPayroll.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {myPayroll.notes ? (
                <p className="text-xs text-text-muted">HR Note: {myPayroll.notes}</p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {canManageHr ? (
        <Card>
          <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-accent" />
              <CardTitle className="text-sm">Admin Payroll Management</CardTitle>
            </div>
            {workspaceMembers.length > 0 ? (
              <Button
                size="sm"
                onClick={() => {
                  const first = workspaceMembers[0];
                  if (first) {
                    openEditorForMember(first.id, payrollByMemberId.get(first.id));
                  }
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Set Member Pay</span>
              </Button>
            ) : null}
          </CardHeader>

          <CardContent>
            {workspaceMembers.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-muted">
                No workspace members found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-text-muted">
                      <th className="py-2 pr-4 font-medium">Employee</th>
                      <th className="py-2 pr-4 font-medium">Frequency</th>
                      <th className="py-2 pr-4 font-medium">Base</th>
                      <th className="py-2 pr-4 font-medium">Net Pay</th>
                      <th className="py-2 pr-4 font-medium">Effective</th>
                      <th className="py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {workspaceMembers.map((member) => {
                      const record = payrollByMemberId.get(member.id);
                      return (
                        <tr key={member.id} className="hover:bg-bg-tertiary/40">
                          <td className="py-2.5 pr-4">
                            <div className="font-medium text-text-primary">
                              {formatUserName(member.user)}
                            </div>
                            <div className="text-[11px] text-text-muted">{member.user.email}</div>
                          </td>
                          <td className="py-2.5 pr-4 text-text-secondary">
                            {record ? record.payFrequency : '—'}
                          </td>
                          <td className="py-2.5 pr-4 text-text-primary">
                            {record
                              ? formatCurrencyAmount(record.baseSalary, record.currency)
                              : '—'}
                          </td>
                          <td className="py-2.5 pr-4 font-semibold text-success">
                            {record
                              ? formatCurrencyAmount(record.netPay, record.currency)
                              : 'Not set'}
                          </td>
                          <td className="py-2.5 pr-4 text-text-muted">
                            {record ? record.effectiveDate : '—'}
                          </td>
                          <td className="py-2.5 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit payroll for ${formatUserName(member.user)}`}
                              onClick={() => {
                                openEditorForMember(member.id, record);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>{record ? 'Edit' : 'Configure'}</span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
        }}
        title="Configure Member Compensation"
        description="Net pay is calculated automatically from base salary, allowances, and deductions."
        size="lg"
      >
        <form
          onSubmit={(event) => {
            void handleSave(event);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="payroll-member-select"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Employee
              </label>
              <Select
                id="payroll-member-select"
                value={targetMemberId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  const existing = payrollByMemberId.get(nextId);
                  openEditorForMember(nextId, existing);
                }}
              >
                {workspaceMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {formatUserName(m.user)} ({m.user.email})
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label
                htmlFor="payroll-effective-date"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Effective Date
              </label>
              <Input
                id="payroll-effective-date"
                type="date"
                value={effectiveDate}
                onChange={(event) => {
                  setEffectiveDate(event.target.value);
                }}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="payroll-base-salary"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Base Salary
              </label>
              <Input
                id="payroll-base-salary"
                type="number"
                min="0"
                step="0.01"
                value={baseSalary}
                onChange={(event) => {
                  setBaseSalary(event.target.value);
                }}
                required
              />
            </div>

            <div>
              <label
                htmlFor="payroll-currency"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Currency
              </label>
              <Input
                id="payroll-currency"
                maxLength={3}
                value={currency}
                onChange={(event) => {
                  setCurrency(event.target.value.toUpperCase());
                }}
                required
              />
            </div>

            <div>
              <label
                htmlFor="payroll-frequency"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Frequency
              </label>
              <Select
                id="payroll-frequency"
                value={payFrequency}
                onChange={(event) => {
                  setPayFrequency(event.target.value as PayFrequency);
                }}
              >
                <option value={PAY_FREQUENCIES.MONTHLY}>Monthly</option>
                <option value={PAY_FREQUENCIES.BIWEEKLY}>Biweekly</option>
                <option value={PAY_FREQUENCIES.WEEKLY}>Weekly</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-md border border-border p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-text-primary">
                <span>Allowances</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAllowances((prev) => [...prev, { label: '', amount: 0 }]);
                  }}
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
              {allowances.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input
                    inputSize="sm"
                    placeholder="Label"
                    value={item.label}
                    onChange={(event) => {
                      const val = event.target.value;
                      setAllowances((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, label: val } : row)),
                      );
                    }}
                  />
                  <Input
                    inputSize="sm"
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-24"
                    value={item.amount}
                    onChange={(event) => {
                      const num = Number(event.target.value);
                      setAllowances((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, amount: num } : row)),
                      );
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Remove allowance"
                    onClick={() => {
                      setAllowances((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="rounded p-1 text-text-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-md border border-border p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-text-primary">
                <span>Deductions</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDeductions((prev) => [...prev, { label: '', amount: 0 }]);
                  }}
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
              {deductions.map((item, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <Input
                    inputSize="sm"
                    placeholder="Label"
                    value={item.label}
                    onChange={(event) => {
                      const val = event.target.value;
                      setDeductions((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, label: val } : row)),
                      );
                    }}
                  />
                  <Input
                    inputSize="sm"
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-24"
                    value={item.amount}
                    onChange={(event) => {
                      const num = Number(event.target.value);
                      setDeductions((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, amount: num } : row)),
                      );
                    }}
                  />
                  <button
                    type="button"
                    aria-label="Remove deduction"
                    onClick={() => {
                      setDeductions((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="rounded p-1 text-text-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="payroll-bank-last4"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Bank Account Last 4 (optional)
              </label>
              <Input
                id="payroll-bank-last4"
                maxLength={4}
                placeholder="e.g. 4242"
                value={bankLast4}
                onChange={(event) => {
                  setBankLast4(event.target.value);
                }}
              />
            </div>

            <div>
              <label
                htmlFor="payroll-notes"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Notes (optional)
              </label>
              <Input
                id="payroll-notes"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                }}
                placeholder="Annual review increment"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs">
            <span className="text-text-secondary">Computed Net Pay</span>
            <span className="text-base font-bold text-success">
              {formatCurrencyAmount(netPreview, currency || 'USD')}
            </span>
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
                setModalOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={upsertPayroll.isPending}>
              {upsertPayroll.isPending ? 'Saving...' : 'Save Payroll'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
