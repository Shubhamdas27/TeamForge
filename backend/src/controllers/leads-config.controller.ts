import { type NextFunction, type Request, type Response } from 'express';
import {
  type CreateCustomFieldInput,
  type CreateLeadScoringRuleInput,
  type CreatePipelineStageInput,
  type LeadIdParam,
  type ReorderPipelineStagesInput,
  type UpdateCustomFieldInput,
  type UpdateLeadScoringRuleInput,
  type UpdatePipelineStageInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  createScoringRule,
  deleteScoringRule,
  listScoringRules,
  recalculateWorkspaceLeadScores,
  updateScoringRule,
} from '../services/lead-scoring.service.js';
import {
  createCustomField,
  createPipelineStage,
  deleteCustomField,
  deletePipelineStage,
  listCustomFields,
  listPipelineStages,
  reorderPipelineStages,
  updateCustomField,
  updatePipelineStage,
} from '../services/pipeline-config.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listPipelineStagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const stages = await listPipelineStages(tenant.workspaceId);
    sendSuccess(res, stages);
  } catch (error) {
    next(error);
  }
}

export async function createPipelineStageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const stage = await createPipelineStage(
      tenant.workspaceId,
      req.body as CreatePipelineStageInput,
    );
    sendSuccess(res, stage, 201);
  } catch (error) {
    next(error);
  }
}

export async function updatePipelineStageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const stage = await updatePipelineStage(
      tenant.workspaceId,
      id,
      req.body as UpdatePipelineStageInput,
    );
    sendSuccess(res, stage);
  } catch (error) {
    next(error);
  }
}

export async function reorderPipelineStagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const stages = await reorderPipelineStages(
      tenant.workspaceId,
      req.body as ReorderPipelineStagesInput,
    );
    sendSuccess(res, stages);
  } catch (error) {
    next(error);
  }
}

export async function deletePipelineStageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    await deletePipelineStage(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listCustomFieldsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const fields = await listCustomFields(tenant.workspaceId);
    sendSuccess(res, fields);
  } catch (error) {
    next(error);
  }
}

export async function createCustomFieldController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const field = await createCustomField(tenant.workspaceId, req.body as CreateCustomFieldInput);
    sendSuccess(res, field, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateCustomFieldController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const field = await updateCustomField(
      tenant.workspaceId,
      id,
      req.body as UpdateCustomFieldInput,
    );
    sendSuccess(res, field);
  } catch (error) {
    next(error);
  }
}

export async function deleteCustomFieldController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    await deleteCustomField(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listScoringRulesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const rules = await listScoringRules(tenant.workspaceId);
    sendSuccess(res, rules);
  } catch (error) {
    next(error);
  }
}

export async function createScoringRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const rule = await createScoringRule(
      tenant.workspaceId,
      req.body as CreateLeadScoringRuleInput,
    );
    sendSuccess(res, rule, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateScoringRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    const rule = await updateScoringRule(
      tenant.workspaceId,
      id,
      req.body as UpdateLeadScoringRuleInput,
    );
    sendSuccess(res, rule);
  } catch (error) {
    next(error);
  }
}

export async function deleteScoringRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as LeadIdParam;
    await deleteScoringRule(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function recalculateScoringRulesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const result = await recalculateWorkspaceLeadScores(tenant.workspaceId);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
}
