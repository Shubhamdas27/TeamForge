import DOMPurify from 'isomorphic-dompurify';
import type { PageDiffLineDto } from '../shared/index.js';

const KB_ALLOWED_TAGS: string[] = [
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'span',
];

const KB_ALLOWED_ATTR: string[] = [
  'href',
  'target',
  'rel',
  'src',
  'alt',
  'title',
  'colspan',
  'rowspan',
];

export function sanitizeKbHtml(rawHtml: string): string {
  if (!rawHtml.trim()) {
    return '';
  }

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: KB_ALLOWED_TAGS,
    ALLOWED_ATTR: KB_ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/api\/v1\/uploads\/)/i,
  });
}

export function htmlToPlainText(html: string): string {
  return html
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|blockquote|pre)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildSearchSnippet(
  title: string,
  markdown: string,
  html: string,
  query: string,
): string {
  const source = (markdown.trim() ? markdown : htmlToPlainText(html)).replace(/\s+/g, ' ').trim();
  if (!source) {
    return title;
  }

  const lowerSource = source.toLowerCase();
  const lowerQuery = query.trim().toLowerCase();
  const matchIdx = lowerQuery ? lowerSource.indexOf(lowerQuery) : -1;
  if (matchIdx === -1) {
    return source.length > 180 ? `${source.slice(0, 177)}...` : source;
  }

  const start = Math.max(0, matchIdx - 60);
  const end = Math.min(source.length, matchIdx + lowerQuery.length + 100);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < source.length ? '...' : '';
  return `${prefix}${source.slice(start, end)}${suffix}`;
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMarkdown(raw: string): string {
  let out = escapeHtmlText(raw);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" />');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/_([^_]+)_/g, '<em>$1</em>');
  return out;
}

export function markdownToSanitizedHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return '';
  }

  const lines = normalized.split('\n');
  const htmlParts: string[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeLists();
      if (inCodeBlock) {
        htmlParts.push(`<pre><code>${escapeHtmlText(codeBuffer.join('\n'))}</code></pre>`);
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeLists();
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      closeLists();
      htmlParts.push('<hr />');
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      closeLists();
      const level = headingMatch[1]?.length ?? 2;
      const body = headingMatch[2] ?? '';
      htmlParts.push(`<h${level}>${formatInlineMarkdown(body)}</h${level}>`);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      closeLists();
      htmlParts.push(`<blockquote><p>${formatInlineMarkdown(trimmed.slice(2))}</p></blockquote>`);
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${formatInlineMarkdown(trimmed.slice(2))}</li>`);
      continue;
    }

    const orderedMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${formatInlineMarkdown(orderedMatch[1] ?? '')}</li>`);
      continue;
    }

    closeLists();
    htmlParts.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
  }

  closeLists();
  if (inCodeBlock && codeBuffer.length > 0) {
    htmlParts.push(`<pre><code>${escapeHtmlText(codeBuffer.join('\n'))}</code></pre>`);
  }

  return sanitizeKbHtml(htmlParts.join(''));
}

export function computeVersionLineDiff(oldText: string, newText: string): PageDiffLineDto[] {
  const oldLines = oldText.replace(/\r\n/g, '\n').split('\n');
  const newLines = newText.replace(/\r\n/g, '\n').split('\n');
  const m = oldLines.length;
  const n = newLines.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      const row = dp[i];
      const nextRow = dp[i + 1];
      if (!row || !nextRow) {
        continue;
      }
      if (oldLines[i] === newLines[j]) {
        row[j] = 1 + (nextRow[j + 1] ?? 0);
      } else {
        row[j] = Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }
  }

  const diff: PageDiffLineDto[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      diff.push({
        type: 'unchanged',
        lineNumberOld: i + 1,
        lineNumberNew: j + 1,
        text: oldLines[i] ?? '',
      });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      diff.push({
        type: 'removed',
        lineNumberOld: i + 1,
        lineNumberNew: null,
        text: oldLines[i] ?? '',
      });
      i += 1;
    } else {
      diff.push({
        type: 'added',
        lineNumberOld: null,
        lineNumberNew: j + 1,
        text: newLines[j] ?? '',
      });
      j += 1;
    }
  }

  while (i < m) {
    diff.push({
      type: 'removed',
      lineNumberOld: i + 1,
      lineNumberNew: null,
      text: oldLines[i] ?? '',
    });
    i += 1;
  }

  while (j < n) {
    diff.push({
      type: 'added',
      lineNumberOld: null,
      lineNumberNew: j + 1,
      text: newLines[j] ?? '',
    });
    j += 1;
  }

  return diff;
}
