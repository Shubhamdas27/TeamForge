import { create } from 'zustand';

export type KbEditorMode = 'rich' | 'markdown';

export interface KbUiState {
  selectedPageId: string | null;
  editorMode: KbEditorMode;
  filterTeamId: string;
  searchQuery: string;
  historyOpen: boolean;
  createModalOpen: boolean;
  createParentId: string | null;
  templateManagerOpen: boolean;
  setSelectedPageId: (pageId: string | null) => void;
  setEditorMode: (mode: KbEditorMode) => void;
  setFilterTeamId: (teamId: string) => void;
  setSearchQuery: (query: string) => void;
  setHistoryOpen: (open: boolean) => void;
  openCreateModal: (parentId?: string | null) => void;
  closeCreateModal: () => void;
  setTemplateManagerOpen: (open: boolean) => void;
}

export const useKbStore = create<KbUiState>()((set) => ({
  selectedPageId: null,
  editorMode: 'rich',
  filterTeamId: '',
  searchQuery: '',
  historyOpen: false,
  createModalOpen: false,
  createParentId: null,
  templateManagerOpen: false,
  setSelectedPageId: (selectedPageId) => {
    set({ selectedPageId });
  },
  setEditorMode: (editorMode) => {
    set({ editorMode });
  },
  setFilterTeamId: (filterTeamId) => {
    set({ filterTeamId });
  },
  setSearchQuery: (searchQuery) => {
    set({ searchQuery });
  },
  setHistoryOpen: (historyOpen) => {
    set({ historyOpen });
  },
  openCreateModal: (parentId = null) => {
    set({ createModalOpen: true, createParentId: parentId });
  },
  closeCreateModal: () => {
    set({ createModalOpen: false, createParentId: null });
  },
  setTemplateManagerOpen: (templateManagerOpen) => {
    set({ templateManagerOpen });
  },
}));
