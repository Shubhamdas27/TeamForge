import { type NextFunction, type Request, type Response } from 'express';
import {
  type AssignOnboardingInput,
  type ChecklistItemParam,
  type CreateOnboardingTemplateInput,
  type HrIdParam,
  type ToggleChecklistItemInput,
  type UpdateOnboardingTemplateInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  assignOnboardingChecklist,
  createOnboardingTemplate,
  deleteOnboardingTemplate,
  listOnboardingChecklists,
  listOnboardingTemplates,
  toggleChecklistItem,
  updateOnboardingTemplate,
} from '../services/onboarding.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listOnboardingTemplatesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const templates = await listOnboardingTemplates(tenant.workspaceId);
    sendSuccess(res, templates);
  } catch (error) {
    next(error);
  }
}

export async function createOnboardingTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createOnboardingTemplate(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateOnboardingTemplateInput,
    );
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateOnboardingTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const updated = await updateOnboardingTemplate(
      tenant.workspaceId,
      id,
      req.body as UpdateOnboardingTemplateInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteOnboardingTemplateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    await deleteOnboardingTemplate(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function assignOnboardingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const assigned = await assignOnboardingChecklist(
      tenant.workspaceId,
      tenant.memberId,
      req.body as AssignOnboardingInput,
    );
    sendSuccess(res, assigned, 201);
  } catch (error) {
    next(error);
  }
}

export async function listOnboardingChecklistsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const rawScope = req.query['scope'];
    const scope =
      rawScope === 'self' || rawScope === 'team' || rawScope === 'all' ? rawScope : undefined;
    const checklists = await listOnboardingChecklists(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      scope,
    );
    sendSuccess(res, checklists);
  } catch (error) {
    next(error);
  }
}

export async function toggleChecklistItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { itemId } = req.params as ChecklistItemParam;
    const { isCompleted } = req.body as ToggleChecklistItemInput;
    const updated = await toggleChecklistItem(
      tenant.workspaceId,
      itemId,
      tenant.memberId,
      tenant.permissions,
      isCompleted,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}
