import {
  BookmarkCheck,
  CheckCircle2,
  History,
  Megaphone,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PAGE_STATUSES, PERMISSIONS, type PageTreeNodeDto } from '../../shared';
import {
  KbAnnouncementsBanner,
  KbCommentsSection,
  KbCreatePageModal,
  KbEditor,
  KbPageTree,
  KbVersionHistoryPanel,
  formatPageStatusLabel,
  getPageStatusBadgeVariant,
  sanitizeClientKbHtml,
} from '../../components/kb';
import { Badge, Button, Card, CardContent, Input, Select, Skeleton } from '@/components/ui';
import {
  useAnnouncementsQuery,
  useCreateKbTemplateMutation,
  useDeletePageMutation,
  useKbTemplatesQuery,
  usePageDetailQuery,
  usePagesTreeQuery,
  useSearchPagesQuery,
  useToggleAnnouncementMutation,
  useTransitionPageStatusMutation,
  useUpdatePageMutation,
} from '../../hooks/use-kb';
import { useCurrentMemberQuery } from '../../hooks/use-members';
import { useTeamTreeQuery } from '../../hooks/use-teams';
import { hasPermission } from '../../hooks/use-workspace-api';
import { useKbStore } from '../../stores/kb-store';

function flattenTreeNodes(nodes: readonly PageTreeNodeDto[]): PageTreeNodeDto[] {
  const flat: PageTreeNodeDto[] = [];
  const walk = (list: readonly PageTreeNodeDto[]) => {
    for (const node of list) {
      flat.push(node);
      if (node.children.length > 0) {
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return flat;
}

export function KbPage() {
  const { pageId: routePageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();

  const { data: currentMember } = useCurrentMemberQuery();
  const permissions = currentMember?.permissions;
  const currentMemberId = currentMember?.member.id ?? null;
  const canRead = hasPermission(permissions, PERMISSIONS.KB_READ);
  const canWrite = hasPermission(permissions, PERMISSIONS.KB_WRITE);
  const canPublish = hasPermission(permissions, PERMISSIONS.KB_PUBLISH);

  const {
    selectedPageId,
    editorMode,
    filterTeamId,
    searchQuery,
    historyOpen,
    createModalOpen,
    createParentId,
    setSelectedPageId,
    setEditorMode,
    setFilterTeamId,
    setSearchQuery,
    setHistoryOpen,
    openCreateModal,
    closeCreateModal,
  } = useKbStore();

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  const { data: teamTree = [] } = useTeamTreeQuery();
  const flatTeams = (() => {
    const list: Array<{
      id: string;
      workspaceId: string;
      name: string;
      description: string | null;
      parentTeamId: string | null;
      memberCount: number;
      createdAt: string;
      updatedAt: string;
    }> = [];
    const walk = (nodes: typeof teamTree) => {
      for (const n of nodes) {
        list.push(n);
        if (n.children.length > 0) {
          walk(n.children);
        }
      }
    };
    walk(teamTree);
    return list;
  })();

  const { data: pagesTree = [], isLoading: isTreeLoading } = usePagesTreeQuery({
    teamId: filterTeamId || undefined,
  });
  const flatPages = flattenTreeNodes(pagesTree);
  const effectivePageId = routePageId ?? selectedPageId ?? flatPages[0]?.id ?? null;

  const { data: announcements = [] } = useAnnouncementsQuery();
  const { data: searchResults = [] } = useSearchPagesQuery(
    debouncedSearch,
    filterTeamId || undefined,
  );
  const { data: pageDetail, isLoading: isPageLoading } = usePageDetailQuery(effectivePageId);
  const { data: templates = [] } = useKbTemplatesQuery();

  const updatePage = useUpdatePageMutation();
  const transitionStatus = useTransitionPageStatusMutation();
  const toggleAnnouncement = useToggleAnnouncementMutation();
  const deletePage = useDeletePageMutation();
  const createTemplate = useCreateKbTemplateMutation();

  const [titleDraft, setTitleDraft] = useState('');
  const [htmlDraft, setHtmlDraft] = useState('');
  const [markdownDraft, setMarkdownDraft] = useState('');
  const [teamDraft, setTeamDraft] = useState('');
  const [dirtyPageId, setDirtyPageId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (pageDetail) {
      setTitleDraft(pageDetail.title);
      setHtmlDraft(pageDetail.contentHtml);
      setMarkdownDraft(pageDetail.contentMarkdown);
      setTeamDraft(pageDetail.teamId ?? '');
      setDirtyPageId(null);
      setStatusFeedback(null);
    }
  }, [pageDetail]);

  if (currentMember && !canRead) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-text-muted">
          You do not have permission (`kb:read`) to view the Knowledge Base.
        </CardContent>
      </Card>
    );
  }

  const selectPage = (id: string) => {
    setSelectedPageId(id);
    setSearchQuery('');
    void navigate(`/kb/${id}`);
  };

  const handleSave = async () => {
    if (!pageDetail) {
      return;
    }
    setStatusFeedback(null);
    try {
      await updatePage.mutateAsync({
        id: pageDetail.id,
        data: {
          title: titleDraft.trim() || pageDetail.title,
          teamId: teamDraft || null,
          contentHtml: htmlDraft,
          contentMarkdown: markdownDraft,
        },
      });
      setDirtyPageId(null);
      setStatusFeedback('Saved new page version');
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'Failed to save changes');
    }
  };

  const handleSaveAsTemplate = async () => {
    if (!pageDetail) {
      return;
    }
    await createTemplate.mutateAsync({
      name: `${titleDraft.trim() || pageDetail.title} Template`,
      category: 'Workspace',
      contentHtml: htmlDraft || pageDetail.contentHtml,
      contentMarkdown: markdownDraft || pageDetail.contentMarkdown,
    });
    setStatusFeedback('Saved current page layout as reusable template');
  };

  const hasUnsavedChanges = dirtyPageId === pageDetail?.id;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Knowledge Base</h1>
          <p className="text-xs text-text-muted">
            Internal wiki, team documentation, publishing workflow, and version diffs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-text-muted" />
            <Input
              inputSize="sm"
              className="pl-8"
              placeholder="Search wiki pages..."
              aria-label="Search wiki pages"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
            />
            {debouncedSearch.trim() && searchResults.length > 0 ? (
              <div className="absolute right-0 left-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-md border border-border bg-bg-elevated p-1.5 shadow-xl">
                {searchResults.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => {
                      selectPage(hit.id);
                    }}
                    className="w-full rounded px-2.5 py-2 text-left text-xs hover:bg-bg-tertiary"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-text-primary">{hit.title}</span>
                      <Badge variant={getPageStatusBadgeVariant(hit.status)}>
                        {formatPageStatusLabel(hit.status)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-text-muted">{hit.snippet}</p>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {canWrite ? (
            <Button
              size="sm"
              onClick={() => {
                openCreateModal(null);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Page</span>
            </Button>
          ) : null}
        </div>
      </div>

      <KbAnnouncementsBanner announcements={announcements} onSelectAnnouncement={selectPage} />

      <div className="flex flex-col gap-5 lg:flex-row">
        <KbPageTree
          nodes={pagesTree}
          teams={flatTeams}
          isLoading={isTreeLoading}
          selectedPageId={effectivePageId}
          filterTeamId={filterTeamId}
          onFilterTeamChange={setFilterTeamId}
          onSelectPage={selectPage}
          onCreatePage={(parentId) => {
            openCreateModal(parentId);
          }}
          canWrite={canWrite}
        />

        <div className="min-w-0 flex-1 space-y-5">
          {!effectivePageId ? (
            <Card>
              <CardContent className="space-y-3 py-12 text-center text-xs text-text-muted">
                <p>Select a page from the hierarchy tree or create your first wiki page.</p>
                {canWrite ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      openCreateModal(null);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create First Page</span>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : isPageLoading || !pageDetail ? (
            <div className="space-y-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-80 w-full" />
            </div>
          ) : (
            <>
              <Card className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getPageStatusBadgeVariant(pageDetail.status)}>
                        {formatPageStatusLabel(pageDetail.status)}
                      </Badge>
                      <Badge variant="default">v{pageDetail.versionCount}</Badge>
                      {canWrite ? (
                        <Select
                          selectSize="sm"
                          className="w-44"
                          aria-label="Page team visibility"
                          value={teamDraft}
                          onChange={(e) => {
                            setTeamDraft(e.target.value);
                            setDirtyPageId(pageDetail.id);
                          }}
                        >
                          <option value="">Workspace-wide</option>
                          {flatTeams.map((t) => (
                            <option key={t.id} value={t.id}>
                              Team: {t.name}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Badge variant="info">{pageDetail.teamName ?? 'Workspace-wide'}</Badge>
                      )}
                    </div>

                    {canWrite ? (
                      <Input
                        value={titleDraft}
                        onChange={(e) => {
                          setTitleDraft(e.target.value);
                          setDirtyPageId(pageDetail.id);
                        }}
                        aria-label="Page title"
                        className="text-lg font-bold"
                      />
                    ) : (
                      <h2 className="text-xl font-bold text-text-primary">{pageDetail.title}</h2>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setHistoryOpen(true);
                      }}
                    >
                      <History className="h-3.5 w-3.5" />
                      <span>History</span>
                    </Button>

                    {canWrite ? (
                      <Button
                        size="sm"
                        disabled={updatePage.isPending || !hasUnsavedChanges}
                        onClick={() => {
                          void handleSave();
                        }}
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>{updatePage.isPending ? 'Saving...' : 'Save'}</span>
                      </Button>
                    ) : null}

                    {canWrite && pageDetail.status === PAGE_STATUSES.DRAFT ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          transitionStatus.mutate({
                            id: pageDetail.id,
                            data: { status: PAGE_STATUSES.IN_REVIEW },
                          });
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Submit Review</span>
                      </Button>
                    ) : null}

                    {canPublish && pageDetail.status !== PAGE_STATUSES.PUBLISHED ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          transitionStatus.mutate({
                            id: pageDetail.id,
                            data: { status: PAGE_STATUSES.PUBLISHED },
                          });
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        <span>Publish</span>
                      </Button>
                    ) : null}

                    {canPublish && pageDetail.status === PAGE_STATUSES.PUBLISHED ? (
                      <Button
                        variant={pageDetail.isPinnedAnnouncement ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => {
                          toggleAnnouncement.mutate({
                            id: pageDetail.id,
                            data: { isPinnedAnnouncement: !pageDetail.isPinnedAnnouncement },
                          });
                        }}
                      >
                        <Megaphone className="h-3.5 w-3.5" />
                        <span>
                          {pageDetail.isPinnedAnnouncement ? 'Unpin Banner' : 'Pin Banner'}
                        </span>
                      </Button>
                    ) : null}

                    {canWrite ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        title="Save current page as template"
                        onClick={() => {
                          void handleSaveAsTemplate();
                        }}
                      >
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}

                    {canPublish || (canWrite && pageDetail.authorId === currentMemberId) ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete page"
                        onClick={() => {
                          void deletePage.mutateAsync(pageDetail.id).then(() => {
                            setSelectedPageId(null);
                            void navigate('/kb');
                          });
                        }}
                        className="text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                {statusFeedback ? (
                  <p className="text-xs text-success" role="status">
                    {statusFeedback}
                  </p>
                ) : null}

                {canWrite ? (
                  <KbEditor
                    pageId={pageDetail.id}
                    initialHtml={pageDetail.contentHtml}
                    initialMarkdown={pageDetail.contentMarkdown}
                    mode={editorMode}
                    onModeChange={setEditorMode}
                    editable={true}
                    onChange={({ contentHtml, contentMarkdown }) => {
                      setHtmlDraft(contentHtml);
                      setMarkdownDraft(contentMarkdown);
                      setDirtyPageId(pageDetail.id);
                    }}
                  />
                ) : (
                  <div
                    className="kb-prose px-1 py-2"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeClientKbHtml(pageDetail.contentHtml),
                    }}
                  />
                )}
              </Card>

              <KbCommentsSection
                pageId={pageDetail.id}
                comments={pageDetail.comments}
                currentMemberId={currentMemberId}
                canWrite={canWrite}
                canPublish={canPublish}
              />

              <KbVersionHistoryPanel
                open={historyOpen}
                onClose={() => {
                  setHistoryOpen(false);
                }}
                pageId={pageDetail.id}
                versions={pageDetail.versions}
                canWrite={canWrite}
              />
            </>
          )}
        </div>
      </div>

      <KbCreatePageModal
        open={createModalOpen}
        onClose={closeCreateModal}
        onCreated={selectPage}
        templates={templates}
        teams={flatTeams}
        flatPages={flatPages}
        initialParentId={createParentId}
      />
    </div>
  );
}
