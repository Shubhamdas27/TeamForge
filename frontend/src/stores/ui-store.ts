import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_MODULES, type AppModule } from '@/constants';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface UiState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  shortcutsModalOpen: boolean;
  tourOpen: boolean;
  hasCompletedTour: boolean;
  activeModule: AppModule;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;
  setShortcutsModalOpen: (open: boolean) => void;
  setTourOpen: (open: boolean) => void;
  completeTour: () => void;
  setActiveModule: (module: AppModule) => void;
}

export function resolveEffectiveTheme(theme: ThemeMode): 'dark' | 'light' {
  if (theme === 'dark' || theme === 'light') {
    return theme;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      shortcutsModalOpen: false,
      tourOpen: false,
      hasCompletedTour: false,
      activeModule: APP_MODULES.DASHBOARD,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => {
          const current = resolveEffectiveTheme(state.theme);
          return { theme: current === 'dark' ? 'light' : 'dark' };
        }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
      toggleMobileSidebar: () =>
        set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),
      setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
      setTourOpen: (tourOpen) => set({ tourOpen }),
      completeTour: () => set({ hasCompletedTour: true, tourOpen: false }),
      setActiveModule: (activeModule) => set({ activeModule }),
    }),
    {
      name: 'teamforge-ui-state',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        hasCompletedTour: state.hasCompletedTour,
      }),
    },
  ),
);
