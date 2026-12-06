import { type NextFunction, type Request, type Response } from 'express';
import {
  listReviewsQuerySchema,
  reviewCycleSummaryQuerySchema,
  type AssignReviewsInput,
  type CreateReviewCycleInput,
  type HrIdParam,
  type SubmitReviewInput,
  type UpdateReviewCycleInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  assignReviewsToCycle,
  createReviewCycle,
  getCycle360Summary,
  listReviewCycles,
  listReviews,
  submitReview,
  updateReviewCycle,
} from '../services/reviews.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listReviewCyclesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const cycles = await listReviewCycles(tenant.workspaceId);
    sendSuccess(res, cycles);
  } catch (error) {
    next(error);
  }
}

export async function createReviewCycleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const cycle = await createReviewCycle(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateReviewCycleInput,
    );
    sendSuccess(res, cycle, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateReviewCycleController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const cycle = await updateReviewCycle(
      tenant.workspaceId,
      id,
      req.body as UpdateReviewCycleInput,
    );
    sendSuccess(res, cycle);
  } catch (error) {
    next(error);
  }
}

export async function assignReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const reviews = await assignReviewsToCycle(
      tenant.workspaceId,
      id,
      req.body as AssignReviewsInput,
    );
    sendSuccess(res, reviews, 201);
  } catch (error) {
    next(error);
  }
}

export async function listReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listReviewsQuerySchema.parse(req.query);
    const reviews = await listReviews(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, reviews);
  } catch (error) {
    next(error);
  }
}

export async function submitReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const updated = await submitReview(
      tenant.workspaceId,
      id,
      tenant.memberId,
      req.body as SubmitReviewInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function getCycle360SummaryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const query = reviewCycleSummaryQuerySchema.parse(req.query);
    const summary = await getCycle360Summary(
      tenant.workspaceId,
      id,
      tenant.memberId,
      tenant.permissions,
      query.revieweeId,
    );
    sendSuccess(res, summary);
  } catch (error) {
    next(error);
  }
}
