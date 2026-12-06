import { type NextFunction, type Request, type Response } from 'express';
import { PERMISSIONS, type PayrollMemberParam, type UpsertPayrollInput } from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  getMemberPayroll,
  listWorkspacePayrolls,
  upsertMemberPayroll,
} from '../services/payroll.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getMyPayrollController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const hasHrManage = tenant.permissions.includes(PERMISSIONS.HR_MANAGE);
    const payroll = await getMemberPayroll(
      tenant.workspaceId,
      tenant.memberId,
      tenant.memberId,
      hasHrManage,
    );
    sendSuccess(res, payroll);
  } catch (error) {
    next(error);
  }
}

export async function listPayrollsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const items = await listWorkspacePayrolls(tenant.workspaceId);
    sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}

export async function getMemberPayrollController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { memberId } = req.params as PayrollMemberParam;
    const hasHrManage = tenant.permissions.includes(PERMISSIONS.HR_MANAGE);
    const payroll = await getMemberPayroll(
      tenant.workspaceId,
      tenant.memberId,
      memberId,
      hasHrManage,
    );
    sendSuccess(res, payroll);
  } catch (error) {
    next(error);
  }
}

export async function upsertPayrollController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { memberId } = req.params as PayrollMemberParam;
    const saved = await upsertMemberPayroll(
      tenant.workspaceId,
      tenant.memberId,
      memberId,
      req.body as UpsertPayrollInput,
    );
    sendSuccess(res, saved);
  } catch (error) {
    next(error);
  }
}
