import { type NextFunction, type Request, type Response } from 'express';
import {
  listLeaveBalancesQuerySchema,
  listLeaveRequestsQuerySchema,
  type AdjustLeaveBalanceInput,
  type CreateLeaveRequestInput,
  type CreateLeaveTypeInput,
  type HrIdParam,
  type ReviewLeaveRequestInput,
  type UpdateLeaveTypeInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  adjustLeaveBalance,
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveRequest,
  createLeaveType,
  deleteLeaveType,
  listLeaveBalances,
  listLeaveRequests,
  listLeaveTypes,
  rejectLeaveRequest,
  updateLeaveType,
} from '../services/hr.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listLeaveTypesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const items = await listLeaveTypes(tenant.workspaceId);
    sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}

export async function createLeaveTypeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createLeaveType(tenant.workspaceId, req.body as CreateLeaveTypeInput);
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateLeaveTypeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const updated = await updateLeaveType(tenant.workspaceId, id, req.body as UpdateLeaveTypeInput);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteLeaveTypeController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    await deleteLeaveType(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listLeaveBalancesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listLeaveBalancesQuerySchema.parse(req.query);
    const balances = await listLeaveBalances(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, balances);
  } catch (error) {
    next(error);
  }
}

export async function adjustLeaveBalanceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const updated = await adjustLeaveBalance(
      tenant.workspaceId,
      req.body as AdjustLeaveBalanceInput,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function listLeaveRequestsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listLeaveRequestsQuerySchema.parse(req.query);
    const requests = await listLeaveRequests(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, requests);
  } catch (error) {
    next(error);
  }
}

export async function createLeaveRequestController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createLeaveRequest(
      tenant.workspaceId,
      tenant.memberId,
      req.body as CreateLeaveRequestInput,
    );
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function approveLeaveRequestController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const { comment } = req.body as ReviewLeaveRequestInput;
    const updated = await approveLeaveRequest(
      tenant.workspaceId,
      id,
      tenant.memberId,
      tenant.permissions,
      comment,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function rejectLeaveRequestController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const { comment } = req.body as ReviewLeaveRequestInput;
    const updated = await rejectLeaveRequest(
      tenant.workspaceId,
      id,
      tenant.memberId,
      tenant.permissions,
      comment,
    );
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function cancelLeaveRequestController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const updated = await cancelLeaveRequest(tenant.workspaceId, id, tenant.memberId);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}
