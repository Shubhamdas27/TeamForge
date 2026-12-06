import { type WorkspaceDto } from '@/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface WorkspaceState {
  activeWorkspaceId: string | null;
  workspaces: WorkspaceDto[];
  setActiveWorkspaceId: (workspaceId: string | null) => void;
  setWorkspaces: (workspaces: WorkspaceDto[]) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeWorkspaceId: null,
      workspaces: [],
      setActiveWorkspaceId: (activeWorkspaceId) => set({ activeWorkspaceId }),
      setWorkspaces: (workspaces) =>
        set((state) => {
          const activeExists = workspaces.some((w) => w.id === state.activeWorkspaceId);
          return {
            workspaces,
            activeWorkspaceId: activeExists ? state.activeWorkspaceId : (workspaces[0]?.id ?? null),
          };
        }),
    }),
    {
      name: 'teamforge-workspace',
      partialize: (state) => ({
        activeWorkspaceId: state.activeWorkspaceId,
      }),
    },
  ),
);
