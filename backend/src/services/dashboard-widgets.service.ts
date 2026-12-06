import { type Prisma } from '@prisma/client';
import {
  ALL_DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_WIDGETS,
  type DashboardWidgetId,
  type DashboardWidgetPreferenceDto,
  type DashboardWidgetsConfigDto,
  type UpdateDashboardWidgetsInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../utils/errors.js';
import { invalidateWorkspaceDashboardCache } from './dashboard-cache.service.js';

const VALID_WIDGET_ID_SET = new Set<string>(ALL_DASHBOARD_WIDGET_IDS);

function isWidgetEntry(
  raw: unknown,
): raw is { id: DashboardWidgetId; enabled: boolean; position: number } {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj['id'] === 'string' &&
    VALID_WIDGET_ID_SET.has(obj['id']) &&
    typeof obj['enabled'] === 'boolean' &&
    typeof obj['position'] === 'number'
  );
}

export function mergeDashboardWidgetPreferences(
  rawConfig: unknown,
): DashboardWidgetPreferenceDto[] {
  const configuredMap = new Map<DashboardWidgetId, DashboardWidgetPreferenceDto>();

  const candidateArray =
    typeof rawConfig === 'object' &&
    rawConfig !== null &&
    'widgets' in rawConfig &&
    Array.isArray((rawConfig as Record<string, unknown>)['widgets'])
      ? ((rawConfig as Record<string, unknown>)['widgets'] as unknown[])
      : Array.isArray(rawConfig)
        ? rawConfig
        : [];

  for (const item of candidateArray) {
    if (isWidgetEntry(item)) {
      configuredMap.set(item.id, {
        id: item.id,
        enabled: item.enabled,
        position: item.position,
      });
    }
  }

  return DEFAULT_DASHBOARD_WIDGETS.map((meta) => {
    const saved = configuredMap.get(meta.id);
    if (saved) {
      return saved;
    }
    return {
      id: meta.id,
      enabled: meta.defaultEnabled,
      position: meta.defaultPosition,
    };
  }).sort((a, b) => a.position - b.position);
}

export async function getDashboardWidgets(workspaceId: string): Promise<DashboardWidgetsConfigDto> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    select: { dashboardConfig: true, updatedAt: true },
  });

  if (!workspace) {
    throw new NotFoundError('Workspace not found');
  }

  return {
    updatedAt: workspace.dashboardConfig ? workspace.updatedAt.toISOString() : null,
    widgets: mergeDashboardWidgetPreferences(workspace.dashboardConfig),
  };
}

export async function updateDashboardWidgets(
  workspaceId: string,
  input: UpdateDashboardWidgetsInput,
): Promise<DashboardWidgetsConfigDto> {
  const existing = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError('Workspace not found');
  }

  const normalized = mergeDashboardWidgetPreferences({ widgets: input.widgets });
  const payload: Prisma.InputJsonObject = {
    widgets: normalized.map((w) => ({
      id: w.id,
      enabled: w.enabled,
      position: w.position,
    })),
  };

  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      dashboardConfig: payload,
    },
    select: {
      dashboardConfig: true,
      updatedAt: true,
    },
  });

  await invalidateWorkspaceDashboardCache(workspaceId);

  return {
    updatedAt: updated.updatedAt.toISOString(),
    widgets: mergeDashboardWidgetPreferences(updated.dashboardConfig),
  };
}
