import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Code,
  Code2,
  FileCode2,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Table as TableIcon,
  Upload,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useUploadKbImageMutation } from '../../hooks/use-kb';
import { type KbEditorMode } from '../../stores/kb-store';
import { cn } from '../../utils/cn';
import { Button, Input } from '@/components/ui';
import { htmlToMarkdownSimple, markdownToHtmlSimple } from './kb-utils';

export interface KbEditorProps {
  pageId: string;
  initialHtml: string;
  initialMarkdown: string;
  mode: KbEditorMode;
  onModeChange: (mode: KbEditorMode) => void;
  onChange: (next: { contentHtml: string; contentMarkdown: string }) => void;
  editable: boolean;
}

export function KbEditor({
  pageId,
  initialHtml,
  initialMarkdown,
  mode,
  onModeChange,
  onChange,
  editable,
}: KbEditorProps) {
  const [markdownDraft, setMarkdownDraft] = useState(
    initialMarkdown || htmlToMarkdownSimple(initialHtml),
  );
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imagePromptOpen, setImagePromptOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const uploadImage = useUploadKbImageMutation();

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          link: { openOnClick: false },
        }),
        TableKit.configure({
          table: { resizable: false },
        }),
        Image.configure({
          inline: false,
        }),
        Placeholder.configure({
          placeholder: 'Write documentation, tables, code blocks, or embed images...',
        }),
      ],
      content: initialHtml || '<p></p>',
      editable,
      editorProps: {
        attributes: {
          class: 'kb-prose min-h-[320px] px-4 py-3 focus:outline-none',
        },
      },
      onUpdate: ({ editor: instance }) => {
        const html = instance.getHTML();
        const md = htmlToMarkdownSimple(html);
        setMarkdownDraft(md);
        onChange({ contentHtml: html, contentMarkdown: md });
      },
    },
    [pageId],
  );

  useEffect(() => {
    editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    setMarkdownDraft(initialMarkdown || htmlToMarkdownSimple(initialHtml));
    if (editor.getHTML() !== initialHtml) {
      editor.commands.setContent(initialHtml || '<p></p>', { emitUpdate: false });
    }
  }, [pageId, initialHtml, initialMarkdown, editor]);

  const handleToggleMode = (nextMode: KbEditorMode) => {
    if (nextMode === mode) {
      return;
    }
    if (nextMode === 'markdown') {
      const html = editor.getHTML();
      const md = htmlToMarkdownSimple(html);
      setMarkdownDraft(md);
      onChange({ contentHtml: html, contentMarkdown: md });
    } else {
      const html = markdownToHtmlSimple(markdownDraft);
      editor.commands.setContent(html, { emitUpdate: false });
      onChange({ contentHtml: html, contentMarkdown: markdownDraft });
    }
    onModeChange(nextMode);
  };

  const handleMarkdownTextChange = (nextMd: string) => {
    setMarkdownDraft(nextMd);
    onChange({
      contentHtml: markdownToHtmlSimple(nextMd),
      contentMarkdown: nextMd,
    });
  };

  const handleInsertImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) {
      return;
    }
    editor.chain().focus().setImage({ src: trimmed, alt: 'Embedded image' }).run();
    setImageUrlInput('');
    setImagePromptOpen(false);
  };

  const handleUploadImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setUploadError(null);
    try {
      const publicUrl = await uploadImage.mutateAsync({ pageId, file });
      editor.chain().focus().setImage({ src: publicUrl, alt: file.name }).run();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload image');
    }
  };

  const handleInsertLink = () => {
    const existingHref = (editor.getAttributes('link') as { href?: string }).href ?? '';
    const href = window.prompt('Enter link URL (https://...)', existingHref);
    if (href === null) {
      return;
    }
    if (href.trim() === '') {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().setLink({ href: href.trim() }).run();
    }
  };

  return (
    <div className="rounded-lg border border-border bg-bg-secondary">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        {editable && mode === 'rich' ? (
          <div
            className="flex flex-wrap items-center gap-1"
            role="toolbar"
            aria-label="Editor formatting"
          >
            <Button
              variant="ghost"
              size="sm"
              aria-label="Heading 1"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 1 }).run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('heading', { level: 1 }) && 'bg-accent-muted text-accent',
              )}
            >
              <Heading1 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Heading 2"
              onClick={() => {
                editor.chain().focus().toggleHeading({ level: 2 }).run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('heading', { level: 2 }) && 'bg-accent-muted text-accent',
              )}
            >
              <Heading2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Bold"
              onClick={() => {
                editor.chain().focus().toggleBold().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('bold') && 'bg-accent-muted text-accent',
              )}
            >
              <Bold className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Italic"
              onClick={() => {
                editor.chain().focus().toggleItalic().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('italic') && 'bg-accent-muted text-accent',
              )}
            >
              <Italic className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Inline code"
              onClick={() => {
                editor.chain().focus().toggleCode().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('code') && 'bg-accent-muted text-accent',
              )}
            >
              <Code className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Code block"
              onClick={() => {
                editor.chain().focus().toggleCodeBlock().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('codeBlock') && 'bg-accent-muted text-accent',
              )}
            >
              <Code2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Bullet list"
              onClick={() => {
                editor.chain().focus().toggleBulletList().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('bulletList') && 'bg-accent-muted text-accent',
              )}
            >
              <List className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Numbered list"
              onClick={() => {
                editor.chain().focus().toggleOrderedList().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('orderedList') && 'bg-accent-muted text-accent',
              )}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Quote"
              onClick={() => {
                editor.chain().focus().toggleBlockquote().run();
              }}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('blockquote') && 'bg-accent-muted text-accent',
              )}
            >
              <Quote className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Insert table"
              onClick={() => {
                editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
              }}
              className="h-7 w-7 p-0"
            >
              <TableIcon className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Insert link"
              onClick={handleInsertLink}
              className={cn(
                'h-7 w-7 p-0',
                editor.isActive('link') && 'bg-accent-muted text-accent',
              )}
            >
              <Link2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Insert image URL"
              onClick={() => {
                setImagePromptOpen((prev) => !prev);
              }}
              className="h-7 w-7 p-0"
            >
              <ImagePlus className="h-3.5 w-3.5" />
            </Button>
            <label
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded px-2 text-xs text-text-secondary hover:bg-bg-tertiary hover:text-text-primary"
              title="Upload image file"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadImage.isPending ? 'Uploading...' : 'Image'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                disabled={uploadImage.isPending}
                onChange={(e) => {
                  void handleUploadImageFile(e);
                }}
              />
            </label>
          </div>
        ) : (
          <span className="text-xs text-text-muted">
            {editable ? 'Raw Markdown Mode' : 'Read-only View'}
          </span>
        )}

        {editable ? (
          <div className="flex items-center gap-1 rounded-md border border-border bg-bg-tertiary p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                handleToggleMode('rich');
              }}
              className={cn(
                'rounded px-2 py-1 font-medium transition-colors',
                mode === 'rich'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              Rich Text
            </button>
            <button
              type="button"
              onClick={() => {
                handleToggleMode('markdown');
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded px-2 py-1 font-medium transition-colors',
                mode === 'markdown'
                  ? 'bg-accent text-accent-foreground'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              <FileCode2 className="h-3 w-3" />
              <span>Markdown</span>
            </button>
          </div>
        ) : null}
      </div>

      {imagePromptOpen && editable && mode === 'rich' ? (
        <div className="flex items-center gap-2 border-b border-border bg-bg-tertiary/60 px-3 py-2">
          <Input
            inputSize="sm"
            placeholder="https://example.com/diagram.png"
            value={imageUrlInput}
            onChange={(e) => {
              setImageUrlInput(e.target.value);
            }}
          />
          <Button size="sm" onClick={handleInsertImageUrl}>
            Embed
          </Button>
        </div>
      ) : null}

      {uploadError ? (
        <p
          className="border-b border-danger/30 bg-danger/10 px-3 py-1.5 text-xs text-danger"
          role="alert"
        >
          {uploadError}
        </p>
      ) : null}

      {mode === 'markdown' && editable ? (
        <textarea
          rows={16}
          aria-label="Markdown editor"
          value={markdownDraft}
          onChange={(e) => {
            handleMarkdownTextChange(e.target.value);
          }}
          placeholder="# Page Heading&#10;&#10;Write Markdown content..."
          className="w-full resize-y bg-bg-primary/40 p-4 font-mono text-xs text-text-primary focus:outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
