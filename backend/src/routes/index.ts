import { Router, type RequestHandler } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createAttendanceRouter } from './attendance.js';
import { authRouter } from './auth.js';
import { createBillingRouter } from './billing.js';
import { createChannelRouter } from './channels.js';
import { createDashboardRouter } from './dashboard.js';
import { docsRouter } from './docs.js';
import { createFeedbackRouter } from './feedback.js';
import { healthRouter } from './health.js';
import { createHolidayRouter } from './holidays.js';
import { createIntegrationsRouter } from './integrations.js';
import { createLeadsRouter } from './leads.js';
import { createLeaveRouter } from './leaves.js';
import { createMemberRouter } from './members.js';
import { createMessageRouter } from './messages.js';
import { createNotificationsRouter } from './notifications.js';
import { createOnboardingRouter } from './onboarding.js';
import { createPagesRouter } from './pages.js';
import { createPayrollRouter } from './payroll.js';
import { createReviewsRouter } from './reviews.js';
import { createRoleRouter } from './roles.js';
import { createTeamRouter } from './teams.js';
import { createUploadRouter } from './uploads.js';
import { createWorkspaceRouter } from './workspaces.js';

export interface ApiRouterDeps {
  authMiddleware?: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createApiV1Router(deps: ApiRouterDeps = {}): Router {
  const router = Router();
  const authMiddleware = deps.authMiddleware ?? requireAuth;
  const scopedDeps = {
    authMiddleware,
    tenantMiddleware: deps.tenantMiddleware,
  };

  router.use('/health', healthRouter);
  router.use('/auth', authRouter);
  router.use('/workspaces', createWorkspaceRouter(scopedDeps));
  router.use('/teams', createTeamRouter(scopedDeps));
  router.use('/roles', createRoleRouter(scopedDeps));
  router.use('/members', createMemberRouter(scopedDeps));
  router.use('/channels', createChannelRouter(scopedDeps));
  router.use('/messages', createMessageRouter(scopedDeps));
  router.use('/uploads', createUploadRouter(scopedDeps));
  router.use('/leaves', createLeaveRouter(scopedDeps));
  router.use('/holidays', createHolidayRouter(scopedDeps));
  router.use('/attendance', createAttendanceRouter(scopedDeps));
  router.use('/payroll', createPayrollRouter(scopedDeps));
  router.use('/reviews', createReviewsRouter(scopedDeps));
  router.use('/onboarding', createOnboardingRouter(scopedDeps));
  router.use('/leads', createLeadsRouter(scopedDeps));
  router.use('/pages', createPagesRouter(scopedDeps));
  router.use('/dashboard', createDashboardRouter(scopedDeps));
  router.use('/notifications', createNotificationsRouter(scopedDeps));
  router.use('/integrations', createIntegrationsRouter(scopedDeps));
  router.use('/billing', createBillingRouter(scopedDeps));
  router.use('/feedback', createFeedbackRouter(scopedDeps));
  router.use('/docs', docsRouter);

  return router;
}
