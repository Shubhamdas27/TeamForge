import { type NextFunction, type Request, type Response } from 'express';
import {
  listPagesQuerySchema,
  pageVersionDiffQuerySchema,
  searchPagesQuerySchema,
  type CreateKbTemplateInput,
  type CreatePageCommentInput,
  type CreatePageInput,
  type KbIdParam,
  type KbPageCommentParams,
  type KbPageVersionParams,
  type PresignKbUploadInput,
  type ToggleAnnouncementInput,
  type TransitionPageStatusInput,
  type UpdateKbTemplateInput,
  type UpdatePageInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  createKbTemplate,
  deleteKbTemplate,
  listKbTemplates,
  updateKbTemplate,
} from '../services/kb-templates.service.js';
import {
  createPage,
  createPageComment,
  deletePage,
  deletePageComment,
  diffPageVersions,
  getPageDetail,
  listActiveAnnouncements,
  listPagesTree,
  restorePageVersion,
  searchPages,
  togglePageAnnouncement,
  transitionPageStatus,
  updatePage,
} from '../services/pages.service.js';
import { createKbPresignedUpload } from '../services/upload.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listPagesTreeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listPagesQuerySchema.parse(req.query);
    const tree = await listPagesTree(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, tree);
  } catch (error) {
    next(error);
  }
}

export async function listAnnouncementsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const announcements = await listActiveAnnouncements(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
    );
    sendSuccess(res, announcements);
  } catch (error) {
    next(error);
  }
}

export async function searchPagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = searchPagesQuerySchema.parse(req.query);
    const results = await searchPages(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, results);
  } catch (error) {
    next(error);
  }
}

export async function getPageDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const page = await getPageDetail(tenant.workspaceId, tenant.memberId, tenant.permissions, id);
    sendSuccess(res, page);
  } catch (error) {
    next(error);
  }
}

export async function createPageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createPage(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      req.body as CreatePageInput,
    );
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function updatePageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const updated = await updatePage(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      req.body as UpdatePageInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function transitionPageStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const updated = await transitionPageStatus(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      req.body as TransitionPageStatusInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function togglePageAnnouncementController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const updated = await togglePageAnnouncement(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      req.body as ToggleAnnouncementInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deletePageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    await deletePage(tenant.workspaceId, tenant.memberId, tenant.permissions, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function diffPageVersionsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id, versionId } = req.params as KbPageVersionParams;
    const query = pageVersionDiffQuerySchema.parse(req.query);
    const diff = await diffPageVersions(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      versionId,
      query.compareToVersionId,
    );
    sendSuccess(res, diff);
  } catch (error) {
    next(error);
  }
}

export async function restorePageVersionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id, versionId } = req.params as KbPageVersionParams;
    const page = await restorePageVersion(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      versionId,
    );
    sendSuccess(res, page);
  } catch (error) {
    next(error);
  }
}

export async function createPageCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const comment = await createPageComment(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      id,
      req.body as CreatePageCommentInput,
    );
    sendSuccess(res, comment, 201);
  } catch (error) {
    next(error);
  }
}

export async function deletePageCommentController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id, commentId } = req.params as KbPageCommentParams;
    await deletePageComment(tenant.workspaceId, tenant.memberId, tenant.permissions, id, commentId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listKbTemplatesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const templates = await listKbTemplates(tenant.workspaceId);
    sendSuccess(res, templates);
  } catch (error) {
    next(error);
  }
}

export async function createKbTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const template = await createKbTemplate(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateKbTemplateInput,
    );
    sendSuccess(res, template, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateKbTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    const template = await updateKbTemplate(
      tenant.workspaceId,
      id,
      req.body as UpdateKbTemplateInput,
    );
    sendSuccess(res, template);
  } catch (error) {
    next(error);
  }
}

export async function deleteKbTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as KbIdParam;
    await deleteKbTemplate(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function presignKbUploadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await createKbPresignedUpload(
      tenant.workspaceId,
      req.body as PresignKbUploadInput,
    );
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}
