import { create } from 'zustand';
import { DASHBOARD_DATE_PRESETS, type DashboardDatePreset, type DashboardScope } from '../shared';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getDaysAgoIso(days: number): string {
  const oneDayMs = 86_400_000;
  return new Date(Date.now() - days * oneDayMs).toISOString().slice(0, 10);
}

export interface DashboardUiState {
  selectedScope: DashboardScope | null;
  datePreset: DashboardDatePreset;
  customStartDate: string;
  customEndDate: string;
  widgetConfigOpen: boolean;
  setSelectedScope: (scope: DashboardScope | null) => void;
  setDatePreset: (preset: DashboardDatePreset) => void;
  setCustomDateRange: (startDate: string, endDate: string) => void;
  setWidgetConfigOpen: (open: boolean) => void;
}

export const useDashboardStore = create<DashboardUiState>()((set) => ({
  selectedScope: null,
  datePreset: DASHBOARD_DATE_PRESETS.THIRTY_DAYS,
  customStartDate: getDaysAgoIso(29),
  customEndDate: getTodayIso(),
  widgetConfigOpen: false,
  setSelectedScope: (selectedScope) => {
    set({ selectedScope });
  },
  setDatePreset: (datePreset) => {
    set({ datePreset });
  },
  setCustomDateRange: (customStartDate, customEndDate) => {
    set({ customStartDate, customEndDate, datePreset: DASHBOARD_DATE_PRESETS.CUSTOM });
  },
  setWidgetConfigOpen: (widgetConfigOpen) => {
    set({ widgetConfigOpen });
  },
}));
