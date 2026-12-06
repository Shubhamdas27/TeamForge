import {
  BarChart3,
  Columns3,
  Download,
  List,
  Plus,
  RotateCcw,
  Settings2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEAD_SOURCES, PERMISSIONS, type LeadSortField, type LeadSource } from '../../shared';
import {
  CsvImportWizard,
  KanbanBoard,
  LeadDetailDrawer,
  LeadFormModal,
  LeadsListView,
  PipelineAnalyticsView,
  PipelineConfigView,
  formatDealValue,
} from '../../components/leads';
import { Button, Card, CardContent, Input, Select } from '@/components/ui';
import {
  useCustomFieldsQuery,
  useExportLeadsCsv,
  useLeadAnalyticsQuery,
  useLeadsListQuery,
  useLeadsPipelineQuery,
  useMoveLeadStageMutation,
  useScoringRulesQuery,
} from '../../hooks/use-leads';
import { useCurrentMemberQuery, useMembersQuery } from '../../hooks/use-members';
import { hasPermission } from '../../hooks/use-workspace-api';
import { useLeadsStore } from '../../stores/leads-store';
import { cn } from '../../utils/cn';
import { formatUserName } from '../../utils/format';

export type LeadsTab = 'kanban' | 'list' | 'analytics' | 'settings';

export interface LeadsPageProps {
  initialTab?: LeadsTab;
}

const LEADS_TABS: ReadonlyArray<{
  id: LeadsTab;
  label: string;
  to: string;
  icon: typeof Columns3;
}> = [
  { id: 'kanban', label: 'Kanban Board', to: '/leads', icon: Columns3 },
  { id: 'list', label: 'Lead List', to: '/leads/list', icon: List },
  { id: 'analytics', label: 'Analytics', to: '/leads/analytics', icon: BarChart3 },
  { id: 'settings', label: 'Pipeline Config', to: '/leads/settings', icon: Settings2 },
];

export function LeadsPage({ initialTab = 'kanban' }: LeadsPageProps) {
  const { data: currentMember } = useCurrentMemberQuery();
  const permissions = currentMember?.permissions;
  const canRead = hasPermission(permissions, PERMISSIONS.LEADS_READ);
  const canWrite = hasPermission(permissions, PERMISSIONS.LEADS_WRITE);
  const canManage = hasPermission(permissions, PERMISSIONS.LEADS_MANAGE);

  const {
    selectedLeadId,
    search,
    stageId,
    assigneeId,
    source,
    minScore,
    sortBy,
    sortOrder,
    page,
    createModalOpen,
    createInitialStageId,
    importWizardOpen,
    setSelectedLeadId,
    setSearch,
    setStageId,
    setAssigneeId,
    setSource,
    setMinScore,
    setSorting,
    setPage,
    resetFilters,
    openCreateModal,
    closeCreateModal,
    setImportWizardOpen,
  } = useLeadsStore();

  const { data: membersData } = useMembersQuery('', 1, 100);
  const members = membersData?.items ?? [];
  const pipelineFilters = {
    search: search.trim() || undefined,
    assigneeId: assigneeId || undefined,
    source: source || undefined,
    minScore: minScore ? Number(minScore) : undefined,
  };

  const { data: pipeline, isLoading: isPipelineLoading } = useLeadsPipelineQuery(pipelineFilters);
  const { data: listData, isLoading: isListLoading } = useLeadsListQuery({
    page,
    limit: 20,
    ...pipelineFilters,
    stageId: stageId || undefined,
    sortBy,
    sortOrder,
  });
  const { data: analytics, isLoading: isAnalyticsLoading } = useLeadAnalyticsQuery();
  const { data: customFieldsList } = useCustomFieldsQuery();
  const { data: scoringRules = [] } = useScoringRulesQuery();

  const moveStage = useMoveLeadStageMutation();
  const exportCsv = useExportLeadsCsv();

  if (currentMember && !canRead) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-text-muted">
          You do not have permission (`leads:read`) to view workspace leads.
        </CardContent>
      </Card>
    );
  }

  const stages = pipeline?.stages ?? [];
  const customFields = customFieldsList ?? pipeline?.customFields ?? [];

  const handleSort = (field: LeadSortField) => {
    if (sortBy === field) {
      setSorting(field, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSorting(field, field === 'name' ? 'asc' : 'desc');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Leads Pipeline</h1>
          <p className="text-xs text-text-muted">
            {pipeline
              ? `${pipeline.totalLeads} active leads • ${formatDealValue(pipeline.totalPipelineValue)} total pipeline value`
              : 'Track prospects across stages, score engagement, and monitor conversion'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              void exportCsv(pipelineFilters);
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </Button>
          {canManage ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setImportWizardOpen(true);
              }}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import CSV</span>
            </Button>
          ) : null}
          {canWrite ? (
            <Button
              size="sm"
              onClick={() => {
                openCreateModal(null);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Lead</span>
            </Button>
          ) : null}
        </div>
      </div>

      <nav
        aria-label="Leads views"
        className="flex flex-wrap items-center gap-4 border-b border-border"
      >
        {LEADS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = initialTab === tab.id;
          return (
            <Link
              key={tab.id}
              to={tab.to}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-2 py-2 text-xs transition-colors',
                active
                  ? 'border-primary font-semibold text-primary'
                  : 'border-transparent font-medium text-on-surface-muted hover:text-text-primary',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {initialTab === 'kanban' || initialTab === 'list' ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-bg-secondary p-2.5">
          <Input
            inputSize="sm"
            className="w-56"
            placeholder="Search name, company, email..."
            aria-label="Search leads"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
          />

          {initialTab === 'list' ? (
            <Select
              selectSize="sm"
              className="w-40"
              aria-label="Filter by stage"
              value={stageId}
              onChange={(e) => {
                setStageId(e.target.value);
              }}
            >
              <option value="">All stages</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          ) : null}

          <Select
            selectSize="sm"
            className="w-44"
            aria-label="Filter by assignee"
            value={assigneeId}
            onChange={(e) => {
              setAssigneeId(e.target.value);
            }}
          >
            <option value="">All assignees</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {formatUserName(m.user)}
              </option>
            ))}
          </Select>

          <Select
            selectSize="sm"
            className="w-36"
            aria-label="Filter by source"
            value={source}
            onChange={(e) => {
              setSource(e.target.value as LeadSource | '');
            }}
          >
            <option value="">All sources</option>
            {Object.values(LEAD_SOURCES).map((src) => (
              <option key={src} value={src}>
                {src.replace('_', ' ')}
              </option>
            ))}
          </Select>

          <Input
            inputSize="sm"
            type="number"
            min="0"
            className="w-28"
            placeholder="Min score"
            aria-label="Minimum lead score"
            value={minScore}
            onChange={(e) => {
              setMinScore(e.target.value);
            }}
          />

          {search || stageId || assigneeId || source || minScore ? (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {initialTab === 'kanban' ? (
        <KanbanBoard
          stages={stages}
          leads={pipeline?.leads ?? []}
          isLoading={isPipelineLoading}
          canWrite={canWrite}
          onSelectLead={(id) => {
            setSelectedLeadId(id);
          }}
          onMoveStage={(leadId, nextStageId) => {
            moveStage.mutate({ id: leadId, data: { stageId: nextStageId } });
          }}
          onAddLead={(targetStageId) => {
            openCreateModal(targetStageId);
          }}
        />
      ) : null}

      {initialTab === 'list' ? (
        <LeadsListView
          leads={listData?.items ?? []}
          meta={listData?.meta}
          isLoading={isListLoading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onPageChange={setPage}
          onSelectLead={(id) => {
            setSelectedLeadId(id);
          }}
        />
      ) : null}

      {initialTab === 'analytics' ? (
        <PipelineAnalyticsView analytics={analytics} isLoading={isAnalyticsLoading} />
      ) : null}

      {initialTab === 'settings' ? (
        <PipelineConfigView
          stages={stages}
          customFields={customFields}
          scoringRules={scoringRules}
          canManage={canManage}
        />
      ) : null}

      <LeadFormModal
        open={createModalOpen}
        onClose={closeCreateModal}
        stages={stages}
        customFields={customFields}
        members={members}
        initialStageId={createInitialStageId}
      />

      <CsvImportWizard
        open={importWizardOpen}
        onClose={() => {
          setImportWizardOpen(false);
        }}
        stages={stages}
        customFields={customFields}
      />

      <LeadDetailDrawer
        leadId={selectedLeadId}
        onClose={() => {
          setSelectedLeadId(null);
        }}
        stages={stages}
        customFields={customFields}
        members={members}
        canWrite={canWrite}
        canManage={canManage}
      />
    </div>
  );
}
