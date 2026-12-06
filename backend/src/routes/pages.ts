import { Router, type RequestHandler } from 'express';
import {
  BILLING_RESOURCES,
  PERMISSIONS,
  createKbTemplateSchema,
  createPageCommentSchema,
  createPageSchema,
  kbIdParamSchema,
  kbPageCommentParamsSchema,
  kbPageVersionParamsSchema,
  listPagesQuerySchema,
  pageVersionDiffQuerySchema,
  presignKbUploadSchema,
  searchPagesQuerySchema,
  toggleAnnouncementSchema,
  transitionPageStatusSchema,
  updateKbTemplateSchema,
  updatePageSchema,
} from '../shared/index.js';
import {
  createKbTemplateController,
  createPageCommentController,
  createPageController,
  deleteKbTemplateController,
  deletePageCommentController,
  deletePageController,
  diffPageVersionsController,
  getPageDetailController,
  listAnnouncementsController,
  listKbTemplatesController,
  listPagesTreeController,
  presignKbUploadController,
  restorePageVersionController,
  searchPagesController,
  togglePageAnnouncementController,
  transitionPageStatusController,
  updateKbTemplateController,
  updatePageController,
} from '../controllers/pages.controller.js';
import { requirePermission } from '../middleware/permissions.js';
import { requirePlanQuota } from '../middleware/plan-gate.js';
import { requireTenant } from '../middleware/tenant.js';
import { validateRequest } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';

export interface PagesRouterDeps {
  authMiddleware: RequestHandler;
  tenantMiddleware?: RequestHandler;
}

export function createPagesRouter(deps: PagesRouterDeps): Router {
  const router = Router();
  const tenantMiddleware = deps.tenantMiddleware ?? requireTenant;

  router.use(deps.authMiddleware, tenantMiddleware);

  // Static discovery, search, uploads, and templates (before /:id)
  router.get(
    '/announcements',
    requirePermission(PERMISSIONS.KB_READ),
    asyncHandler(listAnnouncementsController),
  );
  router.get(
    '/search',
    requirePermission(PERMISSIONS.KB_READ),
    validateRequest({ query: searchPagesQuerySchema }),
    asyncHandler(searchPagesController),
  );
  router.post(
    '/uploads/presign',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ body: presignKbUploadSchema }),
    asyncHandler(presignKbUploadController),
  );
  router.get(
    '/templates',
    requirePermission(PERMISSIONS.KB_READ),
    asyncHandler(listKbTemplatesController),
  );
  router.post(
    '/templates',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ body: createKbTemplateSchema }),
    asyncHandler(createKbTemplateController),
  );
  router.patch(
    '/templates/:id',
    requirePermission(PERMISSIONS.KB_PUBLISH),
    validateRequest({ params: kbIdParamSchema, body: updateKbTemplateSchema }),
    asyncHandler(updateKbTemplateController),
  );
  router.delete(
    '/templates/:id',
    requirePermission(PERMISSIONS.KB_PUBLISH),
    validateRequest({ params: kbIdParamSchema }),
    asyncHandler(deleteKbTemplateController),
  );

  // Hierarchical pages, publishing workflow, versions & comments
  router.get(
    '/',
    requirePermission(PERMISSIONS.KB_READ),
    validateRequest({ query: listPagesQuerySchema }),
    asyncHandler(listPagesTreeController),
  );
  router.post(
    '/',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ body: createPageSchema }),
    requirePlanQuota(BILLING_RESOURCES.PAGES),
    asyncHandler(createPageController),
  );
  router.get(
    '/:id',
    requirePermission(PERMISSIONS.KB_READ),
    validateRequest({ params: kbIdParamSchema }),
    asyncHandler(getPageDetailController),
  );
  router.patch(
    '/:id',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbIdParamSchema, body: updatePageSchema }),
    asyncHandler(updatePageController),
  );
  router.patch(
    '/:id/publish',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbIdParamSchema, body: transitionPageStatusSchema }),
    asyncHandler(transitionPageStatusController),
  );
  router.patch(
    '/:id/announcement',
    requirePermission(PERMISSIONS.KB_PUBLISH),
    validateRequest({ params: kbIdParamSchema, body: toggleAnnouncementSchema }),
    asyncHandler(togglePageAnnouncementController),
  );
  router.delete(
    '/:id',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbIdParamSchema }),
    asyncHandler(deletePageController),
  );
  router.get(
    '/:id/versions/:versionId/diff',
    requirePermission(PERMISSIONS.KB_READ),
    validateRequest({ params: kbPageVersionParamsSchema, query: pageVersionDiffQuerySchema }),
    asyncHandler(diffPageVersionsController),
  );
  router.post(
    '/:id/versions/:versionId/restore',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbPageVersionParamsSchema }),
    asyncHandler(restorePageVersionController),
  );
  router.post(
    '/:id/comments',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbIdParamSchema, body: createPageCommentSchema }),
    asyncHandler(createPageCommentController),
  );
  router.delete(
    '/:id/comments/:commentId',
    requirePermission(PERMISSIONS.KB_WRITE),
    validateRequest({ params: kbPageCommentParamsSchema }),
    asyncHandler(deletePageCommentController),
  );

  return router;
}
