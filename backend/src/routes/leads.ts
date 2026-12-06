import { Router, type RequestHandler } from 'express';
import {
  BILLING_RESOURCES,
  PERMISSIONS,
  createCustomFieldSchema,
  createLeadActivitySchema,
  createLeadSchema,
  createLeadScoringRuleSchema,
  createPipelineStageSchema,
  importLeadsCsvSchema,
  leadIdParamSchema,
  listLeadsQuerySchema,
  moveLeadStageSchema,
  pipelineQuerySchema,
  reorderPipelineStagesSchema,
  updateCustomFieldSchema,
  updateLeadSchema,
  updateLeadScoringRuleSchema,
  updatePipelineStageSchema,
} from '../shared/index.js';
import {
  createCustomFieldController,
  createPipelineStageController,
  createScoringRuleController,
  deleteCustomFieldController,
  deletePipelineStageController,
  deleteScoringRuleController,
  listCustomFieldsController,
  listPipelineStagesController,
  listScoringRulesController,
  recalculateScoringRulesController,
  reorderPipelineStagesController,
  updateCustomFieldController,
  updatePipelineStageController,
  updateScoringRuleController,
} from '../controllers/leads-config.controller.js';
import {
  addLeadActivityController,
  createLeadController,
  deleteLeadController,
  exportLeadsCsvController,
  getLeadAnalyticsController,
  getLeadDetailController,
  getLeadsPipelineController,
  importLeadsCsvController,
  listLeadActivitiesController,
  listLeadsController,
  moveLeadStageController,
  updateLeadController,
} from '../controllers/leads.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requirePlanQuota } from '../middleware/plan-gate.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface LeadsRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createLeadsRouter(deps: LeadsRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  // Static & configuration endpoints (registered before /:id)
  router.get(
    '/pipeline',
    requirePermission(PERMISSIONS.LEADS_READ),
    validateRequest({ query: pipelineQuerySchema }),
    asyncHandler(getLeadsPipelineController),
  );
  router.get(
    '/analytics',
    requirePermission(PERMISSIONS.LEADS_READ),
    asyncHandler(getLeadAnalyticsController),
  );
  router.get(
    '/export',
    requirePermission(PERMISSIONS.LEADS_READ),
    validateRequest({ query: pipelineQuerySchema }),
    asyncHandler(exportLeadsCsvController),
  );
  router.post(
    '/import',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ body: importLeadsCsvSchema }),
    asyncHandler(importLeadsCsvController),
  );

  // Pipeline stages configuration
  router.get(
    '/stages',
    requirePermission(PERMISSIONS.LEADS_READ),
    asyncHandler(listPipelineStagesController),
  );
  router.post(
    '/stages',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ body: createPipelineStageSchema }),
    asyncHandler(createPipelineStageController),
  );
  router.patch(
    '/stages/reorder',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ body: reorderPipelineStagesSchema }),
    asyncHandler(reorderPipelineStagesController),
  );
  router.patch(
    '/stages/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema, body: updatePipelineStageSchema }),
    asyncHandler(updatePipelineStageController),
  );
  router.delete(
    '/stages/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(deletePipelineStageController),
  );

  // Custom fields configuration
  router.get(
    '/custom-fields',
    requirePermission(PERMISSIONS.LEADS_READ),
    asyncHandler(listCustomFieldsController),
  );
  router.post(
    '/custom-fields',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ body: createCustomFieldSchema }),
    asyncHandler(createCustomFieldController),
  );
  router.patch(
    '/custom-fields/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema, body: updateCustomFieldSchema }),
    asyncHandler(updateCustomFieldController),
  );
  router.delete(
    '/custom-fields/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(deleteCustomFieldController),
  );

  // Scoring rules configuration
  router.get(
    '/scoring-rules',
    requirePermission(PERMISSIONS.LEADS_READ),
    asyncHandler(listScoringRulesController),
  );
  router.post(
    '/scoring-rules',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ body: createLeadScoringRuleSchema }),
    asyncHandler(createScoringRuleController),
  );
  router.post(
    '/scoring-rules/recalculate',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    asyncHandler(recalculateScoringRulesController),
  );
  router.patch(
    '/scoring-rules/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema, body: updateLeadScoringRuleSchema }),
    asyncHandler(updateScoringRuleController),
  );
  router.delete(
    '/scoring-rules/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(deleteScoringRuleController),
  );

  // Lead CRUD & workflow endpoints
  router.get(
    '/',
    requirePermission(PERMISSIONS.LEADS_READ),
    validateRequest({ query: listLeadsQuerySchema }),
    asyncHandler(listLeadsController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.LEADS_WRITE),
    validateRequest({ body: createLeadSchema }),
    requirePlanQuota(BILLING_RESOURCES.LEADS),
    asyncHandler(createLeadController),
  );
  router.get(
    '/:id',
    requirePermission(PERMISSIONS.LEADS_READ),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(getLeadDetailController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.LEADS_WRITE),
    validateRequest({ params: leadIdParamSchema, body: updateLeadSchema }),
    asyncHandler(updateLeadController),
  );
  router.patch(
    '/:id/stage',
    requirePermission(PERMISSIONS.LEADS_WRITE),
    validateRequest({ params: leadIdParamSchema, body: moveLeadStageSchema }),
    asyncHandler(moveLeadStageController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.LEADS_MANAGE),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(deleteLeadController),
  );
  router.get(
    '/:id/activities',
    requirePermission(PERMISSIONS.LEADS_READ),
    validateRequest({ params: leadIdParamSchema }),
    asyncHandler(listLeadActivitiesController),
  );
  router.post(
    '/:id/activities',
    requirePermission(PERMISSIONS.LEADS_WRITE),
    validateRequest({ params: leadIdParamSchema, body: createLeadActivitySchema }),
    asyncHandler(addLeadActivityController),
  );

  return router;
}
