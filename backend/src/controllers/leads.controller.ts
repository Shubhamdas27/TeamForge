import { type NextFunction, type Request, type Response } from 'express';
import {
  listLeadsQuerySchema,
  pipelineQuerySchema,
  type CreateLeadActivityInput,
  type CreateLeadInput,
  type ImportLeadsCsvInput,
  type LeadIdParam,
  type MoveLeadStageInput,
  type UpdateLeadInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  addLeadActivity,
  createLead,
  deleteLead,
  exportLeadsCsv,
  getLeadDetail,
  getLeadsPipeline,
  getPipelineAnalytics,
  importLeadsBatch,
  listLeadActivities,
  listLeadsPaginated,
  moveLeadStage,
  updateLead,
} from '../services/leads.service.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';

export async function getLeadsPipelineController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = pipelineQuerySchema.parse(req.query);
    const data = await getLeadsPipeline(tenant.workspaceId, query);
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
}

export async function getLeadAnalyticsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const analytics = await getPipelineAnalytics(tenant.workspaceId);
    sendSuccess(res, analytics);
  } catch (error) {
    next(error);
  }
}

export async function exportLeadsCsvController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = pipelineQuerySchema.parse(req.query);
    const csv = await exportLeadsCsv(tenant.workspaceId, query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="teamforge-leads.csv"');
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}

export async function importLeadsCsvController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await importLeadsBatch(
      tenant.workspaceId,
      tenant.memberId,
      req.body as ImportLeadsCsvInput,
    );
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function listLeadsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listLeadsQuerySchema.parse(req.query);
    const result = await listLeadsPaginated(tenant.workspaceId, query);
    sendPaginated(res, result.items, result.meta);
  } catch (error) {
    next(error);
  }
}

export async function getLeadDetailController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const lead = await getLeadDetail(tenant.workspaceId, id);
    sendSuccess(res, lead);
  } catch (error) {
    next(error);
  }
}

export async function createLeadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const lead = await createLead(tenant.workspaceId, tenant.memberId, req.body as CreateLeadInput);
    sendSuccess(res, lead, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateLeadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const lead = await updateLead(
      tenant.workspaceId,
      tenant.memberId,
      id,
      req.body as UpdateLeadInput,
    );
    sendSuccess(res, lead);
  } catch (error) {
    next(error);
  }
}

export async function moveLeadStageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const lead = await moveLeadStage(
      tenant.workspaceId,
      tenant.memberId,
      id,
      req.body as MoveLeadStageInput,
    );
    sendSuccess(res, lead);
  } catch (error) {
    next(error);
  }
}

export async function deleteLeadController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    await deleteLead(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listLeadActivitiesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const activities = await listLeadActivities(tenant.workspaceId, id);
    sendSuccess(res, activities);
  } catch (error) {
    next(error);
  }
}

export async function addLeadActivityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const activity = await addLeadActivity(
      tenant.workspaceId,
      tenant.memberId,
      id,
      req.body as CreateLeadActivityInput,
    );
    sendSuccess(res, activity, 201);
  } catch (error) {
    next(error);
  }
}
