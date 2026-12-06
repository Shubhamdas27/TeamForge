import { Fragment, type ReactNode } from 'react';

export interface FormattedMessageProps {
  content: string;
}

const INLINE_TOKEN_REGEX =
  /(`[^`]+`|\*\*[^*]+\*\*|_[^_]+_|https?:\/\/[^\s<]+|@[a-zA-Z0-9][a-zA-Z0-9._-]*(?:\s[a-zA-Z0-9][a-zA-Z0-9._-]*)?)/g;

function renderInlineTokens(text: string): ReactNode[] {
  const parts = text.split(INLINE_TOKEN_REGEX);
  return parts.map((part, index) => {
    if (!part) {
      return null;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          className="rounded bg-bg-tertiary px-1.5 py-0.5 font-mono text-xs text-accent"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className="font-semibold text-text-primary">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length >= 2) {
      return (
        <em key={index} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline hover:text-accent-hover"
        >
          {part}
        </a>
      );
    }
    if (part.startsWith('@')) {
      return (
        <span key={index} className="rounded bg-accent-muted px-1 py-0.5 font-medium text-accent">
          {part}
        </span>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export function FormattedMessage({ content }: FormattedMessageProps) {
  if (!content) {
    return null;
  }

  const codeBlockSegments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-1.5 break-words text-sm leading-relaxed text-text-primary">
      {codeBlockSegments.map((segment, blockIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```') && segment.length >= 6) {
          const inner = segment.slice(3, -3).replace(/^\w*\n/, '');
          return (
            <pre
              key={blockIdx}
              className="overflow-x-auto rounded-md border border-border bg-bg-tertiary p-2.5 font-mono text-xs text-text-primary"
            >
              <code>{inner}</code>
            </pre>
          );
        }

        const lines = segment.split('\n');
        return (
          <p key={blockIdx} className="whitespace-pre-wrap">
            {lines.map((line, lineIdx) => (
              <Fragment key={lineIdx}>
                {lineIdx > 0 ? <br /> : null}
                {renderInlineTokens(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
