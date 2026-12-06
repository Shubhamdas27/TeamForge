import { create } from 'zustand';
import { LEAD_SORT_FIELDS, type LeadSortField, type LeadSource } from '../shared';

export interface LeadsUiState {
  selectedLeadId: string | null;
  search: string;
  stageId: string;
  assigneeId: string;
  source: LeadSource | '';
  minScore: string;
  sortBy: LeadSortField;
  sortOrder: 'asc' | 'desc';
  page: number;
  createModalOpen: boolean;
  createInitialStageId: string | null;
  importWizardOpen: boolean;
  setSelectedLeadId: (leadId: string | null) => void;
  setSearch: (search: string) => void;
  setStageId: (stageId: string) => void;
  setAssigneeId: (assigneeId: string) => void;
  setSource: (source: LeadSource | '') => void;
  setMinScore: (minScore: string) => void;
  setSorting: (sortBy: LeadSortField, sortOrder: 'asc' | 'desc') => void;
  setPage: (page: number) => void;
  resetFilters: () => void;
  openCreateModal: (stageId?: string | null) => void;
  closeCreateModal: () => void;
  setImportWizardOpen: (open: boolean) => void;
}

export const useLeadsStore = create<LeadsUiState>()((set) => ({
  selectedLeadId: null,
  search: '',
  stageId: '',
  assigneeId: '',
  source: '',
  minScore: '',
  sortBy: LEAD_SORT_FIELDS.UPDATED_AT,
  sortOrder: 'desc',
  page: 1,
  createModalOpen: false,
  createInitialStageId: null,
  importWizardOpen: false,
  setSelectedLeadId: (selectedLeadId) => {
    set({ selectedLeadId });
  },
  setSearch: (search) => {
    set({ search, page: 1 });
  },
  setStageId: (stageId) => {
    set({ stageId, page: 1 });
  },
  setAssigneeId: (assigneeId) => {
    set({ assigneeId, page: 1 });
  },
  setSource: (source) => {
    set({ source, page: 1 });
  },
  setMinScore: (minScore) => {
    set({ minScore, page: 1 });
  },
  setSorting: (sortBy, sortOrder) => {
    set({ sortBy, sortOrder, page: 1 });
  },
  setPage: (page) => {
    set({ page });
  },
  resetFilters: () => {
    set({
      search: '',
      stageId: '',
      assigneeId: '',
      source: '',
      minScore: '',
      page: 1,
    });
  },
  openCreateModal: (stageId = null) => {
    set({ createModalOpen: true, createInitialStageId: stageId });
  },
  closeCreateModal: () => {
    set({ createModalOpen: false, createInitialStageId: null });
  },
  setImportWizardOpen: (importWizardOpen) => {
    set({ importWizardOpen });
  },
}));
