import DOMPurify from 'dompurify';
import type { BadgeVariant } from '@/components/ui';
import { PAGE_STATUSES, type PageStatus } from '../../shared';

export function sanitizeClientKbHtml(rawHtml: string): string {
  if (!rawHtml.trim()) {
    return '';
  }

  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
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
    ],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title', 'colspan', 'rowspan'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick'],
  });
}

export function getPageStatusBadgeVariant(status: PageStatus): BadgeVariant {
  switch (status) {
    case PAGE_STATUSES.PUBLISHED:
      return 'success';
    case PAGE_STATUSES.IN_REVIEW:
      return 'warning';
    case PAGE_STATUSES.DRAFT:
      return 'default';
  }
}

export function formatPageStatusLabel(status: PageStatus): string {
  switch (status) {
    case PAGE_STATUSES.PUBLISHED:
      return 'Published';
    case PAGE_STATUSES.IN_REVIEW:
      return 'In Review';
    case PAGE_STATUSES.DRAFT:
      return 'Draft';
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMd(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" />');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/_([^_]+)_/g, '<em>$1</em>');
  return out;
}

export function markdownToHtmlSimple(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return '<p></p>';
  }

  const lines = normalized.split('\n');
  const parts: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      parts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      parts.push('</ol>');
      inOl = false;
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      closeLists();
      if (inCode) {
        parts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) {
      closeLists();
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      closeLists();
      parts.push('<hr />');
      continue;
    }

    const heading = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (heading) {
      closeLists();
      const lvl = heading[1]?.length ?? 2;
      parts.push(`<h${lvl}>${renderInlineMd(heading[2] ?? '')}</h${lvl}>`);
      continue;
    }

    if (trimmed.startsWith('> ')) {
      closeLists();
      parts.push(`<blockquote><p>${renderInlineMd(trimmed.slice(2))}</p></blockquote>`);
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (inOl) {
        parts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        parts.push('<ul>');
        inUl = true;
      }
      parts.push(`<li>${renderInlineMd(trimmed.slice(2))}</li>`);
      continue;
    }

    const ordered = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (ordered) {
      if (inUl) {
        parts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        parts.push('<ol>');
        inOl = true;
      }
      parts.push(`<li>${renderInlineMd(ordered[1] ?? '')}</li>`);
      continue;
    }

    closeLists();
    parts.push(`<p>${renderInlineMd(trimmed)}</p>`);
  }

  closeLists();
  return sanitizeClientKbHtml(parts.join(''));
}

function serializeChildNodes(node: Node): string {
  return Array.from(node.childNodes).map(serializeNodeToMarkdown).join('');
}

function serializeNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const inner = serializeChildNodes(el);

  switch (tag) {
    case 'h1':
      return `# ${inner.trim()}\n\n`;
    case 'h2':
      return `## ${inner.trim()}\n\n`;
    case 'h3':
      return `### ${inner.trim()}\n\n`;
    case 'h4':
      return `#### ${inner.trim()}\n\n`;
    case 'p':
      return inner.trim() ? `${inner.trim()}\n\n` : '\n';
    case 'br':
      return '\n';
    case 'hr':
      return '---\n\n';
    case 'strong':
    case 'b':
      return `**${inner}**`;
    case 'em':
    case 'i':
      return `_${inner}_`;
    case 'code':
      return el.parentElement?.tagName.toLowerCase() === 'pre' ? inner : `\`${inner}\``;
    case 'pre':
      return `\`\`\`\n${el.textContent}\n\`\`\`\n\n`;
    case 'blockquote':
      return `${inner
        .trim()
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n')}\n\n`;
    case 'ul':
      return `${Array.from(el.children)
        .map((li) => `- ${serializeChildNodes(li).trim()}`)
        .join('\n')}\n\n`;
    case 'ol':
      return `${Array.from(el.children)
        .map((li, idx) => `${idx + 1}. ${serializeChildNodes(li).trim()}`)
        .join('\n')}\n\n`;
    case 'a': {
      const href = el.getAttribute('href') ?? '';
      return `[${inner}](${href})`;
    }
    case 'img': {
      const src = el.getAttribute('src') ?? '';
      const alt = el.getAttribute('alt') ?? 'image';
      return `![${alt}](${src})\n\n`;
    }
    case 'table': {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.children).map((cell) => cell.textContent.trim()),
      );
      if (rows.length === 0) {
        return '';
      }
      const header = rows[0] ?? [];
      const divider = header.map(() => '---');
      const bodyRows = rows.slice(1);
      const mdRows = [header, divider, ...bodyRows].map((r) => `| ${r.join(' | ')} |`);
      return `${mdRows.join('\n')}\n\n`;
    }
    default:
      return inner;
  }
}

export function htmlToMarkdownSimple(html: string): string {
  if (!html.trim()) {
    return '';
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return serializeChildNodes(doc.body)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
