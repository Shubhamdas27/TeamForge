import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { useState } from 'react';
import {
  LEAD_SOURCES,
  type CustomFieldDto,
  type ImportLeadRowInput,
  type LeadImportResultDto,
  type LeadSource,
  type PipelineStageDto,
} from '../../shared';
import { useImportLeadsCsvMutation } from '../../hooks/use-leads';
import { Badge, Button, Modal, Select } from '@/components/ui';
import { autoMapCsvHeader, parseCsvText, type CsvTargetField } from './leads-utils';

export interface CsvImportWizardProps {
  open: boolean;
  onClose: () => void;
  stages: readonly PipelineStageDto[];
  customFields: readonly CustomFieldDto[];
}

export function CsvImportWizard({ open, onClose, stages, customFields }: CsvImportWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawCsv, setRawCsv] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [columnMap, setColumnMap] = useState<CsvTargetField[]>([]);
  const [defaultStageId, setDefaultStageId] = useState('');
  const [result, setResult] = useState<LeadImportResultDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const importMutation = useImportLeadsCsvMutation();

  const handleClose = () => {
    setStep(1);
    setRawCsv('');
    setHeaders([]);
    setRows([]);
    setColumnMap([]);
    setResult(null);
    setErrorMessage(null);
    onClose();
  };

  const handleParse = (csvContent: string) => {
    setErrorMessage(null);
    const parsed = parseCsvText(csvContent);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setErrorMessage('CSV must contain a header row and at least one lead row.');
      return;
    }
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    setColumnMap(parsed.headers.map(autoMapCsvHeader));
    setStep(2);
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) {
      return;
    }
    const text = await file.text();
    setRawCsv(text);
    handleParse(text);
  };

  const handleRunImport = async () => {
    setErrorMessage(null);
    if (!columnMap.includes('name')) {
      setErrorMessage('Please map at least one CSV column to Lead Name.');
      return;
    }

    const mappedRows: ImportLeadRowInput[] = rows.map((rowCells) => {
      const customFieldObj: Record<string, string | number> = {};
      const item: ImportLeadRowInput = {
        name: '',
        customFields: customFieldObj,
      };

      headers.forEach((_h, idx) => {
        const target = columnMap[idx] ?? 'skip';
        const cell = rowCells[idx] ?? '';
        if (!cell || target === 'skip') {
          return;
        }
        if (target.startsWith('custom:')) {
          const key = target.slice('custom:'.length);
          customFieldObj[key] = cell;
          return;
        }
        switch (target) {
          case 'name':
            item.name = cell;
            break;
          case 'email':
            item.email = cell;
            break;
          case 'phone':
            item.phone = cell;
            break;
          case 'company':
            item.company = cell;
            break;
          case 'title':
            item.title = cell;
            break;
          case 'estimatedValue': {
            const parsedNum = Number(cell.replace(/[^0-9.-]/g, ''));
            if (Number.isFinite(parsedNum) && parsedNum >= 0) {
              item.estimatedValue = parsedNum;
            }
            break;
          }
          case 'source': {
            const normalized = cell.trim().toLowerCase() as LeadSource;
            if ((Object.values(LEAD_SOURCES) as string[]).includes(normalized)) {
              item.source = normalized;
            }
            break;
          }
          case 'stageName':
            item.stageName = cell;
            break;
          case 'notes':
            item.notes = cell;
            break;
        }
      });

      return item;
    });

    try {
      const importResult = await importMutation.mutateAsync({
        rows: mappedRows,
        ...(defaultStageId ? { defaultStageId } : {}),
      });
      setResult(importResult);
      setStep(3);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to import leads CSV');
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="CSV Lead Import Wizard" size="lg">
      <div className="space-y-4 text-xs">
        <div className="flex items-center gap-2 border-b border-border pb-2.5 text-[11px]">
          <Badge variant={step === 1 ? 'info' : 'success'}>1. Upload CSV</Badge>
          <span className="text-text-muted">→</span>
          <Badge variant={step === 2 ? 'info' : step === 3 ? 'success' : 'default'}>
            2. Map Columns
          </Badge>
          <span className="text-text-muted">→</span>
          <Badge variant={step === 3 ? 'success' : 'default'}>3. Summary</Badge>
        </div>

        {errorMessage ? (
          <p className="rounded border border-danger/40 bg-danger/10 p-2 text-danger" role="alert">
            {errorMessage}
          </p>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-bg-tertiary/40 p-6 text-center hover:border-accent">
              <Upload className="h-6 w-6 text-accent" />
              <span className="font-medium text-text-primary">Choose a .csv file</span>
              <span className="text-[11px] text-text-muted">
                Columns supported: Name, Email, Phone, Company, Title, Value, Stage, Source
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  void handleFileChange(e.target.files?.[0] ?? null);
                }}
              />
            </label>

            <div>
              <label className="mb-1 block font-medium text-text-secondary">
                Or paste CSV content directly
              </label>
              <textarea
                rows={5}
                value={rawCsv}
                onChange={(e) => {
                  setRawCsv(e.target.value);
                }}
                placeholder="Name,Email,Company,Value&#10;Alice Prospect,alice@acme.com,Acme Inc,12000"
                className="w-full rounded-md border border-border bg-bg-tertiary p-2.5 font-mono text-[11px] text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!rawCsv.trim()}
                onClick={() => {
                  handleParse(rawCsv);
                }}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Preview & Map Columns</span>
              </Button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-text-secondary">
                Found <strong>{rows.length}</strong> lead row(s) across{' '}
                <strong>{headers.length}</strong> columns.
              </span>
              <div className="flex items-center gap-2">
                <span className="text-text-muted">Default Stage:</span>
                <Select
                  selectSize="sm"
                  className="w-44"
                  value={defaultStageId}
                  onChange={(e) => {
                    setDefaultStageId(e.target.value);
                  }}
                >
                  <option value="">Workspace Default Stage</option>
                  {stages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto rounded-md border border-border p-3">
              {headers.map((header, idx) => (
                <div key={`${header}-${idx}`} className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-text-primary">{header}</div>
                    <div className="truncate text-[11px] text-text-muted">
                      Sample: {rows[0]?.[idx] ?? '—'}
                    </div>
                  </div>
                  <Select
                    selectSize="sm"
                    aria-label={`Map column ${header}`}
                    className="w-48"
                    value={columnMap[idx] ?? 'skip'}
                    onChange={(e) => {
                      const next = [...columnMap];
                      next[idx] = e.target.value as CsvTargetField;
                      setColumnMap(next);
                    }}
                  >
                    <option value="skip">Skip column</option>
                    <option value="name">Lead Name *</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="company">Company</option>
                    <option value="title">Job Title</option>
                    <option value="estimatedValue">Estimated Value</option>
                    <option value="source">Source</option>
                    <option value="stageName">Stage Name</option>
                    <option value="notes">Notes</option>
                    {customFields.map((cf) => (
                      <option key={cf.id} value={`custom:${cf.key}`}>
                        Custom: {cf.name}
                      </option>
                    ))}
                  </Select>
                </div>
              ))}
            </div>

            <div className="flex justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep(1);
                }}
              >
                Back
              </Button>
              <Button
                size="sm"
                disabled={importMutation.isPending}
                onClick={() => {
                  void handleRunImport();
                }}
              >
                {importMutation.isPending ? 'Importing...' : `Import ${rows.length} Leads`}
              </Button>
            </div>
          </div>
        ) : null}

        {step === 3 && result ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/10 p-3 text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Imported <strong>{result.importedCount}</strong> leads successfully (
                {result.skippedCount} skipped).
              </span>
            </div>

            {result.errors.length > 0 ? (
              <div className="max-h-36 overflow-y-auto rounded border border-border bg-bg-tertiary p-2.5">
                {result.errors.map((err) => (
                  <div key={`${err.row}-${err.reason}`} className="text-[11px] text-danger">
                    Row {err.row}: {err.reason}
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button size="sm" onClick={handleClose}>
                Done
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
