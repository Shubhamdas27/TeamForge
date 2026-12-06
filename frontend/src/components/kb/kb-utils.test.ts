import { describe, expect, it } from 'vitest';
import {
  formatPageStatusLabel,
  getPageStatusBadgeVariant,
  htmlToMarkdownSimple,
  markdownToHtmlSimple,
  sanitizeClientKbHtml,
} from './kb-utils';
import { PAGE_STATUSES } from '../../shared';

describe('kb-utils', () => {
  it('strips dangerous HTML tags, event handlers, and inline styles while keeping safe markup', () => {
    const dirty =
      '<h1>Runbook</h1><script>alert(1)</script><p style="color:red" onclick="evil()">Read <a href="javascript:alert(2)">bad</a> and <a href="https://example.com" rel="noopener noreferrer">good</a></p><img src="https://cdn.example.com/a.png" alt="Diagram" onerror="evil()" />';

    const clean = sanitizeClientKbHtml(dirty);

    expect(clean).toContain('<h1>Runbook</h1>');
    expect(clean).toContain('https://example.com');
    expect(clean).toContain('<img');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('style=');
    expect(clean).not.toContain('javascript:');
  });

  it('converts markdown headings, lists, emphasis, code blocks, and links to sanitized HTML', () => {
    const md = [
      '# Architecture',
      '',
      'Use **strict** types and _clean_ APIs with `zod`.',
      '',
      '- First item',
      '- Second item',
      '',
      '1. Step one',
      '',
      '```',
      'const ok = true;',
      '```',
    ].join('\n');

    const html = markdownToHtmlSimple(md);

    expect(html).toContain('<h1>Architecture</h1>');
    expect(html).toContain('<strong>strict</strong>');
    expect(html).toContain('<em>clean</em>');
    expect(html).toContain('<code>zod</code>');
    expect(html).toContain('<ul><li>First item</li><li>Second item</li></ul>');
    expect(html).toContain('<ol><li>Step one</li></ol>');
    expect(html).toContain('<pre><code>const ok = true;</code></pre>');
  });

  it('serializes rich HTML elements including tables back into markdown', () => {
    const html =
      '<h2>API Spec</h2><p>Read <strong>carefully</strong>.</p><ul><li>One</li><li>Two</li></ul><table><thead><tr><th>Col A</th><th>Col B</th></tr></thead><tbody><tr><td>Val 1</td><td>Val 2</td></tr></tbody></table>';

    const md = htmlToMarkdownSimple(html);

    expect(md).toContain('## API Spec');
    expect(md).toContain('Read **carefully**.');
    expect(md).toContain('- One\n- Two');
    expect(md).toContain('| Col A | Col B |');
    expect(md).toContain('| Val 1 | Val 2 |');
  });

  it('maps publishing statuses to badge variants and display labels', () => {
    expect(getPageStatusBadgeVariant(PAGE_STATUSES.DRAFT)).toBe('default');
    expect(getPageStatusBadgeVariant(PAGE_STATUSES.IN_REVIEW)).toBe('warning');
    expect(getPageStatusBadgeVariant(PAGE_STATUSES.PUBLISHED)).toBe('success');
    expect(formatPageStatusLabel(PAGE_STATUSES.IN_REVIEW)).toBe('In Review');
  });
});
