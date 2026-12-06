import { MessageSquare, Reply, Trash2 } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import { type PageCommentDto } from '../../shared';
import { useCreatePageCommentMutation, useDeletePageCommentMutation } from '../../hooks/use-kb';
import { Avatar, Button } from '@/components/ui';

export interface KbCommentsSectionProps {
  pageId: string;
  comments: readonly PageCommentDto[];
  currentMemberId: string | null;
  canWrite: boolean;
  canPublish: boolean;
}

export function KbCommentsSection({
  pageId,
  comments,
  currentMemberId,
  canWrite,
  canPublish,
}: KbCommentsSectionProps) {
  const [content, setContent] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createComment = useCreatePageCommentMutation();
  const deleteComment = useDeletePageCommentMutation();

  const rootComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, PageCommentDto[]>();
  for (const comment of comments) {
    if (comment.parentCommentId) {
      const bucket = repliesByParent.get(comment.parentCommentId) ?? [];
      bucket.push(comment);
      repliesByParent.set(comment.parentCommentId, bucket);
    }
  }

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!content.trim()) {
      return;
    }
    setErrorMessage(null);
    try {
      await createComment.mutateAsync({
        pageId,
        data: {
          content: content.trim(),
          parentCommentId: replyToId,
        },
      });
      setContent('');
      setReplyToId(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to post comment');
    }
  };

  return (
    <section
      aria-label="Page comments"
      className="space-y-4 rounded-lg border border-border bg-bg-secondary p-4 text-xs"
    >
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-accent" />
        <h3 className="text-sm font-semibold text-text-primary">Comments ({comments.length})</h3>
      </div>

      {rootComments.length === 0 ? (
        <p className="text-text-muted">No comments yet. Start a discussion on this page.</p>
      ) : (
        <ul className="space-y-3">
          {rootComments.map((comment) => {
            const replies = repliesByParent.get(comment.id) ?? [];
            const canRemove = canPublish || comment.authorId === currentMemberId;
            return (
              <li
                key={comment.id}
                className="space-y-2 rounded-md border border-border bg-bg-tertiary p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Avatar name={comment.author.name} src={comment.author.avatarUrl} size="xs" />
                    <div>
                      <span className="font-semibold text-text-primary">{comment.author.name}</span>
                      <span className="ml-2 text-[11px] text-text-muted">
                        {new Date(comment.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {canWrite ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Reply to ${comment.author.name}`}
                        onClick={() => {
                          setReplyToId(comment.id);
                        }}
                        className="h-6 px-2 text-[11px]"
                      >
                        <Reply className="h-3 w-3" />
                        <span>Reply</span>
                      </Button>
                    ) : null}
                    {canRemove ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete comment"
                        onClick={() => {
                          deleteComment.mutate({ pageId, commentId: comment.id });
                        }}
                        className="h-6 px-1.5 text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                <p className="whitespace-pre-wrap text-text-primary">{comment.content}</p>

                {replies.length > 0 ? (
                  <ul className="ml-4 space-y-2 border-l border-border pl-3">
                    {replies.map((reply) => {
                      const canRemoveReply = canPublish || reply.authorId === currentMemberId;
                      return (
                        <li
                          key={reply.id}
                          className="rounded border border-border/70 bg-bg-secondary p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Avatar
                                name={reply.author.name}
                                src={reply.author.avatarUrl}
                                size="xs"
                              />
                              <span className="font-semibold text-text-primary">
                                {reply.author.name}
                              </span>
                              <span className="text-[10px] text-text-muted">
                                {new Date(reply.createdAt).toLocaleString()}
                              </span>
                            </div>
                            {canRemoveReply ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label="Delete reply"
                                onClick={() => {
                                  deleteComment.mutate({ pageId, commentId: reply.id });
                                }}
                                className="h-6 px-1.5 text-danger hover:bg-danger/10"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            ) : null}
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-text-secondary">
                            {reply.content}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {canWrite ? (
        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="space-y-2 border-t border-border pt-3"
        >
          {replyToId ? (
            <div className="flex items-center justify-between rounded bg-bg-tertiary px-2.5 py-1 text-[11px] text-text-secondary">
              <span>Replying to thread comment</span>
              <button
                type="button"
                onClick={() => {
                  setReplyToId(null);
                }}
                className="text-accent hover:underline"
              >
                Cancel reply
              </button>
            </div>
          ) : null}

          <textarea
            rows={2}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
            }}
            placeholder="Write a comment or feedback..."
            required
            className="w-full rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
          />

          {errorMessage ? (
            <p className="text-xs text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={createComment.isPending}>
              {createComment.isPending ? 'Posting...' : 'Post Comment'}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
