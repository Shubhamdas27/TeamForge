import { beforeEach, describe, expect, it } from 'vitest';
import { APP_MODULES } from '@/constants';
import { resolveEffectiveTheme, useUiStore } from './ui-store';

describe('useUiStore', () => {
  beforeEach(() => {
    useUiStore.setState({
      theme: 'light',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      shortcutsModalOpen: false,
      tourOpen: false,
      hasCompletedTour: false,
      activeModule: APP_MODULES.DASHBOARD,
    });
  });

  it('should toggle theme between light and dark and resolve system mode', () => {
    expect(useUiStore.getState().theme).toBe('light');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe('dark');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe('light');

    useUiStore.getState().setTheme('system');
    expect(useUiStore.getState().theme).toBe('system');
    expect(['dark', 'light']).toContain(resolveEffectiveTheme('system'));
  });

  it('should toggle sidebar collapse, mobile drawer, and tour completion state', () => {
    expect(useUiStore.getState().sidebarCollapsed).toBe(false);
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);

    useUiStore.getState().toggleMobileSidebar();
    expect(useUiStore.getState().mobileSidebarOpen).toBe(true);

    useUiStore.getState().completeTour();
    expect(useUiStore.getState().hasCompletedTour).toBe(true);
    expect(useUiStore.getState().tourOpen).toBe(false);
  });

  it('should update active module', () => {
    useUiStore.getState().setActiveModule(APP_MODULES.CHAT);
    expect(useUiStore.getState().activeModule).toBe(APP_MODULES.CHAT);
  });
});
