import { type NextFunction, type Request, type Response } from 'express';
import {
  listAttendanceQuerySchema,
  listHolidaysQuerySchema,
  type AttendanceActionInput,
  type CreateHolidayInput,
  type HrIdParam,
  type UpdateHolidayInput,
} from '../shared/index.js';
import { requireRequestTenant } from '../lib/request-context.js';
import {
  clockInAttendance,
  clockOutAttendance,
  listAttendanceSummary,
} from '../services/attendance.service.js';
import {
  createHoliday,
  deleteHoliday,
  listHolidays,
  updateHoliday,
} from '../services/hr.service.js';
import { sendSuccess } from '../utils/response.js';

export async function listHolidaysController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listHolidaysQuerySchema.parse(req.query);
    const holidays = await listHolidays(tenant.workspaceId, query);
    sendSuccess(res, holidays);
  } catch (error) {
    next(error);
  }
}

export async function createHolidayController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const created = await createHoliday(tenant.workspaceId, req.body as CreateHolidayInput);
    sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
}

export async function updateHolidayController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    const updated = await updateHoliday(tenant.workspaceId, id, req.body as UpdateHolidayInput);
    sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
}

export async function deleteHolidayController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const { id } = req.params as HrIdParam;
    await deleteHoliday(tenant.workspaceId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function listAttendanceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const query = listAttendanceQuerySchema.parse(req.query);
    const summary = await listAttendanceSummary(
      tenant.workspaceId,
      tenant.memberId,
      tenant.permissions,
      query,
    );
    sendSuccess(res, summary);
  } catch (error) {
    next(error);
  }
}

export async function clockInController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const record = await clockInAttendance(
      tenant.workspaceId,
      tenant.memberId,
      req.body as AttendanceActionInput,
    );
    sendSuccess(res, record, 201);
  } catch (error) {
    next(error);
  }
}

export async function clockOutController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenant = requireRequestTenant(req);
    const record = await clockOutAttendance(
      tenant.workspaceId,
      tenant.memberId,
      req.body as AttendanceActionInput,
    );
    sendSuccess(res, record);
  } catch (error) {
    next(error);
  }
}
