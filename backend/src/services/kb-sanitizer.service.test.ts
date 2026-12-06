import { describe, expect, it } from 'vitest';
import {
  buildSearchSnippet,
  computeVersionLineDiff,
  markdownToSanitizedHtml,
  sanitizeKbHtml,
} from './kb-sanitizer.service.js';

describe('kb-sanitizer.service', () => {
  it('should sanitize XSS scripts and unsafe attributes while preserving tables and safe images', () => {
    const dirty =
      '<h1>Runbook</h1><script>alert(1)</script><p onclick="evil()">Check steps:</p><table><thead><tr><th>Step</th></tr></thead><tbody><tr><td>Deploy</td></tr></tbody></table><img src="javascript:alert(2)" alt="bad" /><img src="/api/v1/uploads/files/ws/p/arch.png?sig=abc" alt="Architecture" />';
    const clean = sanitizeKbHtml(dirty);

    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('<h1>Runbook</h1>');
    expect(clean).toContain('<table>');
    expect(clean).toContain('src="/api/v1/uploads/files/ws/p/arch.png?sig=abc"');
  });

  it('should convert markdown blocks to sanitized HTML and compute search snippets', () => {
    const html = markdownToSanitizedHtml(
      '# Architecture\n\n- Service layer\n- Postgres database\n\n```\npnpm test\n```',
    );
    expect(html).toContain('<h1>Architecture</h1>');
    expect(html).toContain('<ul><li>Service layer</li><li>Postgres database</li></ul>');
    expect(html).toContain('<pre><code>pnpm test</code></pre>');

    const snippet = buildSearchSnippet(
      'Architecture',
      'TeamForge runs Postgres database with tenant row scoping.',
      '',
      'Postgres',
    );
    expect(snippet).toContain('Postgres database');
  });

  it('should compute accurate line-by-line version diffs across added, removed, and unchanged lines', () => {
    const diff = computeVersionLineDiff(
      '# Title\nFirst paragraph\nOld step',
      '# Title\nFirst paragraph\nNew step\nExtra checklist line',
    );

    expect(diff).toEqual([
      { type: 'unchanged', lineNumberOld: 1, lineNumberNew: 1, text: '# Title' },
      { type: 'unchanged', lineNumberOld: 2, lineNumberNew: 2, text: 'First paragraph' },
      { type: 'removed', lineNumberOld: 3, lineNumberNew: null, text: 'Old step' },
      { type: 'added', lineNumberOld: null, lineNumberNew: 3, text: 'New step' },
      { type: 'added', lineNumberOld: null, lineNumberNew: 4, text: 'Extra checklist line' },
    ]);
  });
});
