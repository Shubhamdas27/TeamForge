import { describe, expect, it } from 'vitest';
import { autoMapCsvHeader, formatStageDwellHours, parseCsvText } from './leads-utils';

describe('leads-utils', () => {
  it('parses quoted CSV fields and handles newlines without splitting inside quotes', () => {
    const csv =
      'Name,Email,Company,Value\n"Doe, Jane",jane@acme.com,"Acme ""Global"" Inc",15000\nAlex,alex@beta.io,Beta,5000';
    const parsed = parseCsvText(csv);

    expect(parsed.headers).toEqual(['Name', 'Email', 'Company', 'Value']);
    expect(parsed.rows).toEqual([
      ['Doe, Jane', 'jane@acme.com', 'Acme "Global" Inc', '15000'],
      ['Alex', 'alex@beta.io', 'Beta', '5000'],
    ]);
  });

  it('auto-maps common CSV header aliases and formats stage dwell hours cleanly', () => {
    expect(autoMapCsvHeader('Full Name')).toBe('name');
    expect(autoMapCsvHeader('Work Email')).toBe('email');
    expect(autoMapCsvHeader('Deal Value')).toBe('estimatedValue');
    expect(autoMapCsvHeader('Unknown Column')).toBe('skip');

    expect(formatStageDwellHours(0.4)).toBe('< 1h');
    expect(formatStageDwellHours(6)).toBe('6h');
    expect(formatStageDwellHours(28)).toBe('1d 4h');
  });
});
