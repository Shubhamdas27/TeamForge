import { z } from 'zod';
import { DASHBOARD_SCOPES, DASHBOARD_WIDGET_IDS } from '../constants/dashboard.js';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const dashboardStatsQuerySchema = z
  .object({
    scope: z.enum([DASHBOARD_SCOPES.SELF, DASHBOARD_SCOPES.TEAM, DASHBOARD_SCOPES.ALL]).optional(),
    startDate: z.string().regex(DATE_ONLY_REGEX, 'startDate must use YYYY-MM-DD format').optional(),
    endDate: z.string().regex(DATE_ONLY_REGEX, 'endDate must use YYYY-MM-DD format').optional(),
    refresh: z.coerce.boolean().optional(),
  })
  .refine(
    (value) => {
      if (value.startDate && value.endDate) {
        return value.endDate >= value.startDate;
      }
      return true;
    },
    {
      message: 'endDate must be on or after startDate',
      path: ['endDate'],
    },
  );

export type DashboardStatsQuery = z.infer<typeof dashboardStatsQuerySchema>;

const widgetIdSchema = z.enum([
  DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW,
  DASHBOARD_WIDGET_IDS.LEAVE_SUMMARY,
  DASHBOARD_WIDGET_IDS.ATTENDANCE_STATS,
  DASHBOARD_WIDGET_IDS.LEADS_FUNNEL,
  DASHBOARD_WIDGET_IDS.REVENUE_METRICS,
  DASHBOARD_WIDGET_IDS.TASK_COMPLETION,
  DASHBOARD_WIDGET_IDS.ACTIVITY_FEED,
]);

export const dashboardWidgetPreferenceSchema = z.object({
  id: widgetIdSchema,
  enabled: z.boolean(),
  position: z.number().int().min(0).max(50),
});

export const updateDashboardWidgetsSchema = z
  .object({
    widgets: z.array(dashboardWidgetPreferenceSchema).min(1).max(20),
  })
  .refine(
    (value) => {
      const ids = new Set(value.widgets.map((w) => w.id));
      return ids.size === value.widgets.length;
    },
    {
      message: 'Duplicate widget IDs are not allowed',
      path: ['widgets'],
    },
  );

export type UpdateDashboardWidgetsInput = z.infer<typeof updateDashboardWidgetsSchema>;
