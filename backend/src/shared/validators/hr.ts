import { z } from 'zod';
import { LEAVE_REQUEST_STATUSES } from '../constants/hr.js';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export const hrIdParamSchema = z.object({
  id: z.string().uuid('Invalid record ID'),
});

export const createLeaveTypeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  code: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[A-Za-z0-9_-]+$/, 'Code may contain letters, numbers, underscores, and hyphens'),
  defaultAllocation: z.number().min(0).max(365),
  isPaid: z.boolean().optional(),
  requiresApproval: z.boolean().optional(),
  color: z.string().regex(HEX_COLOR_REGEX, 'Color must be a 6-digit hex code').optional(),
});

export const updateLeaveTypeSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    defaultAllocation: z.number().min(0).max(365).optional(),
    isPaid: z.boolean().optional(),
    requiresApproval: z.boolean().optional(),
    color: z.string().regex(HEX_COLOR_REGEX, 'Color must be a 6-digit hex code').optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listLeaveBalancesQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  memberId: z.string().uuid('Invalid member ID').optional(),
});

export const adjustLeaveBalanceSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
  leaveTypeId: z.string().uuid('Invalid leave type ID'),
  year: z.number().int().min(2000).max(2100),
  allocated: z.number().min(0).max(365),
});

export const createLeaveRequestSchema = z
  .object({
    leaveTypeId: z.string().uuid('Invalid leave type ID'),
    startDate: z.string().regex(DATE_ONLY_REGEX, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(DATE_ONLY_REGEX, 'End date must be YYYY-MM-DD'),
    isHalfDay: z.boolean().optional(),
    reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(1000),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be on or after start date',
    path: ['endDate'],
  })
  .refine((data) => !data.isHalfDay || data.startDate === data.endDate, {
    message: 'Half-day requests must start and end on the same date',
    path: ['endDate'],
  });

export const listLeaveRequestsQuerySchema = z.object({
  status: z
    .enum([
      LEAVE_REQUEST_STATUSES.PENDING,
      LEAVE_REQUEST_STATUSES.APPROVED,
      LEAVE_REQUEST_STATUSES.REJECTED,
      LEAVE_REQUEST_STATUSES.CANCELLED,
    ])
    .optional(),
  scope: z.enum(['self', 'team', 'all']).optional(),
  memberId: z.string().uuid('Invalid member ID').optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const reviewLeaveRequestSchema = z.object({
  comment: z.string().trim().max(500).optional(),
});

export const createHolidaySchema = z.object({
  name: z.string().trim().min(2).max(120),
  date: z.string().regex(DATE_ONLY_REGEX, 'Date must be YYYY-MM-DD'),
  isRegional: z.boolean().optional(),
  region: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().max(300).nullable().optional(),
});

export const updateHolidaySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    date: z.string().regex(DATE_ONLY_REGEX, 'Date must be YYYY-MM-DD').optional(),
    isRegional: z.boolean().optional(),
    region: z.string().trim().max(80).nullable().optional(),
    description: z.string().trim().max(300).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listHolidaysQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  region: z.string().trim().max(80).optional(),
});

export const attendanceActionSchema = z.object({
  notes: z.string().trim().max(500).optional(),
});

export const listAttendanceQuerySchema = z.object({
  startDate: z.string().regex(DATE_ONLY_REGEX, 'Start date must be YYYY-MM-DD').optional(),
  endDate: z.string().regex(DATE_ONLY_REGEX, 'End date must be YYYY-MM-DD').optional(),
  memberId: z.string().uuid('Invalid member ID').optional(),
  scope: z.enum(['self', 'team', 'all']).optional(),
});

export type HrIdParam = z.infer<typeof hrIdParamSchema>;
export type CreateLeaveTypeInput = z.infer<typeof createLeaveTypeSchema>;
export type UpdateLeaveTypeInput = z.infer<typeof updateLeaveTypeSchema>;
export type ListLeaveBalancesQuery = z.infer<typeof listLeaveBalancesQuerySchema>;
export type AdjustLeaveBalanceInput = z.infer<typeof adjustLeaveBalanceSchema>;
export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type ListLeaveRequestsQuery = z.infer<typeof listLeaveRequestsQuerySchema>;
export type ReviewLeaveRequestInput = z.infer<typeof reviewLeaveRequestSchema>;
export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;
export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;
export type ListHolidaysQuery = z.infer<typeof listHolidaysQuerySchema>;
export type AttendanceActionInput = z.infer<typeof attendanceActionSchema>;
export type ListAttendanceQuery = z.infer<typeof listAttendanceQuerySchema>;
