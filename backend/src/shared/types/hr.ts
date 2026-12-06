import type { AttendanceStatus, LeaveRequestStatus } from '../constants/hr.js';

export interface HrPersonDto {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface LeaveTypeDto {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  defaultAllocation: number;
  isPaid: boolean;
  requiresApproval: boolean;
  color: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeaveBalanceDto {
  id: string;
  workspaceId: string;
  memberId: string;
  memberName: string;
  leaveTypeId: string;
  leaveTypeName: string;
  leaveTypeCode: string;
  leaveTypeColor: string;
  year: number;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
  updatedAt: string;
}

export interface LeaveRequestDto {
  id: string;
  workspaceId: string;
  memberId: string;
  member: HrPersonDto;
  leaveTypeId: string;
  leaveType: {
    id: string;
    name: string;
    code: string;
    color: string;
    isPaid: boolean;
  };
  startDate: string;
  endDate: string;
  days: number;
  isHalfDay: boolean;
  reason: string;
  status: LeaveRequestStatus;
  approverId: string | null;
  approver: HrPersonDto | null;
  reviewComment: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HolidayDto {
  id: string;
  workspaceId: string;
  name: string;
  date: string;
  isRegional: boolean;
  region: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceDto {
  id: string;
  workspaceId: string;
  memberId: string;
  member: HrPersonDto;
  date: string;
  clockIn: string;
  clockOut: string | null;
  totalMinutes: number;
  status: AttendanceStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceSummaryDto {
  records: AttendanceDto[];
  today: AttendanceDto | null;
  weeklyMinutes: number;
  monthlyMinutes: number;
  daysPresent: number;
}
