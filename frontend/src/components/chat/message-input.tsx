import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  AtSign,
  Bold,
  Code,
  FileCode,
  FileText,
  Italic,
  Paperclip,
  SendHorizontal,
  Smile,
  X,
} from 'lucide-react';
import type { AttachmentDto } from '../../shared';
import { Button } from '@/components/ui';
import { formatAttachmentSize, QUICK_EMOJIS } from './chat-utils';

export interface MentionOption {
  memberId: string;
  name: string;
  email: string;
}

export interface MessageInputProps {
  placeholder?: string;
  disabled?: boolean;
  isSending?: boolean;
  isUploading?: boolean;
  mentionOptions?: MentionOption[];
  onUploadFile?: (file: File) => Promise<AttachmentDto>;
  onTypingChange?: (isTyping: boolean) => void;
  onSend: (payload: {
    content: string;
    attachments: AttachmentDto[];
    mentions: string[];
  }) => Promise<void>;
}

export function MessageInput({
  placeholder = 'Write a message...',
  disabled = false,
  isSending = false,
  isUploading = false,
  mentionOptions = [],
  onUploadFile,
  onTypingChange,
  onSend,
}: MessageInputProps) {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AttachmentDto[]>([]);
  const [mentions, setMentions] = useState<string[]>([]);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const lastTypingEmitRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current !== null) {
        window.clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const stopTypingSoon = () => {
    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    onTypingChange?.(false);
  };

  const notifyTyping = () => {
    if (!onTypingChange) {
      return;
    }
    const now = Date.now();
    if (now - lastTypingEmitRef.current > 1800) {
      lastTypingEmitRef.current = now;
      onTypingChange(true);
    }
    if (typingTimeoutRef.current !== null) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingChange(false);
      typingTimeoutRef.current = null;
    }, 3000);
  };

  const wrapSelection = (prefix: string, suffix: string, fallback = 'text') => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prefix}${fallback}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || fallback;
    const next = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    setContent(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const detectMentionTrigger = (nextText: string, cursorPos: number) => {
    const beforeCursor = nextText.slice(0, cursorPos);
    const match = beforeCursor.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
    if (match) {
      setMentionQuery((match[1] ?? '').toLowerCase());
    } else {
      setMentionQuery(null);
    }
  };

  const filteredMentions =
    mentionQuery === null
      ? []
      : mentionOptions
          .filter(
            (opt) =>
              opt.name.toLowerCase().includes(mentionQuery) ||
              opt.email.toLowerCase().includes(mentionQuery),
          )
          .slice(0, 6);

  const insertMention = (option: MentionOption) => {
    const el = textareaRef.current;
    const cursorPos = el?.selectionStart ?? content.length;
    const beforeCursor = content.slice(0, cursorPos);
    const afterCursor = content.slice(cursorPos);
    const replacedBefore = beforeCursor.replace(/@([a-zA-Z0-9._-]*)$/, `@${option.name} `);
    setContent(`${replacedBefore}${afterCursor}`);
    setMentions((prev) => (prev.includes(option.memberId) ? prev : [...prev, option.memberId]));
    setMentionQuery(null);
    el?.focus();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onUploadFile) {
      return;
    }
    setUploadError(null);
    try {
      const uploaded = await onUploadFile(file);
      setAttachments((prev) => [...prev, uploaded]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed');
    }
  };

  const handleSend = async () => {
    const trimmed = content.trim();
    if ((!trimmed && attachments.length === 0) || disabled || isSending || isUploading) {
      return;
    }

    stopTypingSoon();
    setShowEmojiPicker(false);
    setMentionQuery(null);

    const payload = {
      content: trimmed,
      attachments,
      mentions,
    };

    setContent('');
    setAttachments([]);
    setMentions([]);

    try {
      await onSend(payload);
    } catch {
      setContent(payload.content);
      setAttachments(payload.attachments);
      setMentions(payload.mentions);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && filteredMentions.length > 0) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMentionQuery(null);
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        const first = filteredMentions[0];
        if (first) {
          insertMention(first);
        }
        return;
      }
    }

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  const canSubmit =
    !disabled &&
    !isSending &&
    !isUploading &&
    (content.trim().length > 0 || attachments.length > 0);

  return (
    <div className="relative rounded-lg border border-border bg-bg-secondary p-2">
      {mentionQuery !== null && filteredMentions.length > 0 ? (
        <div
          role="listbox"
          aria-label="Mention member"
          className="absolute bottom-full left-0 z-20 mb-1 w-64 rounded-md border border-border bg-bg-elevated p-1 shadow-lg"
        >
          {filteredMentions.map((option) => (
            <button
              key={option.memberId}
              type="button"
              onClick={() => {
                insertMention(option);
              }}
              className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-text-primary hover:bg-accent-muted"
            >
              <span className="truncate font-medium">@{option.name}</span>
              <span className="ml-2 truncate text-[11px] text-text-muted">{option.email}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="mb-1.5 flex items-center gap-1 border-b border-border/70 pb-1.5">
        <button
          type="button"
          title="Bold"
          aria-label="Bold"
          disabled={disabled}
          onClick={() => {
            wrapSelection('**', '**', 'bold');
          }}
          className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Italic"
          aria-label="Italic"
          disabled={disabled}
          onClick={() => {
            wrapSelection('_', '_', 'italic');
          }}
          className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Inline code"
          aria-label="Inline code"
          disabled={disabled}
          onClick={() => {
            wrapSelection('`', '`', 'code');
          }}
          className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
        >
          <Code className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Code block"
          aria-label="Code block"
          disabled={disabled}
          onClick={() => {
            wrapSelection('```\n', '\n```', 'code');
          }}
          className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
        >
          <FileCode className="h-3.5 w-3.5" />
        </button>

        {mentionOptions.length > 0 ? (
          <button
            type="button"
            title="Mention member"
            aria-label="Mention member"
            disabled={disabled}
            onClick={() => {
              const next = `${content}@`;
              setContent(next);
              setMentionQuery('');
              textareaRef.current?.focus();
            }}
            className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
          >
            <AtSign className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <div className="relative">
          <button
            type="button"
            title="Insert emoji"
            aria-label="Insert emoji"
            disabled={disabled}
            onClick={() => {
              setShowEmojiPicker((prev) => !prev);
            }}
            className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
          >
            <Smile className="h-3.5 w-3.5" />
          </button>
          {showEmojiPicker ? (
            <div className="absolute bottom-8 left-0 z-20 flex gap-1 rounded-md border border-border bg-bg-elevated p-1 shadow-md">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    setContent((prev) => `${prev}${emoji}`);
                    setShowEmojiPicker(false);
                    textareaRef.current?.focus();
                  }}
                  className="rounded px-1.5 py-1 text-sm hover:bg-bg-tertiary"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {onUploadFile ? (
          <>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(event) => {
                void handleFileChange(event);
              }}
            />
            <button
              type="button"
              title="Attach file"
              aria-label="Attach file"
              disabled={disabled || isUploading}
              onClick={() => {
                fileInputRef.current?.click();
              }}
              className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-40"
            >
              <Paperclip className="h-3.5 w-3.5" />
            </button>
          </>
        ) : null}
      </div>

      {attachments.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {attachments.map((att) => (
            <div
              key={att.key}
              className="inline-flex items-center gap-1.5 rounded border border-border bg-bg-tertiary px-2 py-1 text-xs text-text-primary"
            >
              <FileText className="h-3.5 w-3.5 text-accent" />
              <span className="max-w-[160px] truncate">{att.name}</span>
              <span className="text-[11px] text-text-muted">{formatAttachmentSize(att.size)}</span>
              <button
                type="button"
                aria-label={`Remove ${att.name}`}
                onClick={() => {
                  setAttachments((prev) => prev.filter((item) => item.key !== att.key));
                }}
                className="text-text-muted hover:text-danger"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {isUploading ? <p className="mb-1 text-xs text-accent">Uploading attachment...</p> : null}

      {uploadError ? (
        <p className="mb-1 text-xs text-danger" role="alert">
          {uploadError}
        </p>
      ) : null}

      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={content}
          disabled={disabled}
          rows={2}
          placeholder={placeholder}
          onChange={(event) => {
            const val = event.target.value;
            setContent(val);
            detectMentionTrigger(val, event.target.selectionStart);
            notifyTyping();
          }}
          onBlur={() => {
            stopTypingSoon();
          }}
          onKeyDown={handleKeyDown}
          className="max-h-40 min-h-[44px] flex-1 resize-y bg-transparent px-1 py-1 text-sm text-text-primary placeholder:text-text-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />

        <Button
          size="sm"
          disabled={!canSubmit}
          aria-label="Send message"
          onClick={() => {
            void handleSend();
          }}
        >
          <SendHorizontal className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
