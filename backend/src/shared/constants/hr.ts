export const LEAVE_REQUEST_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
} as const;

export type LeaveRequestStatus =
  (typeof LEAVE_REQUEST_STATUSES)[keyof typeof LEAVE_REQUEST_STATUSES];

export const ATTENDANCE_STATUSES = {
  PRESENT: 'present',
  LATE: 'late',
  HALF_DAY: 'half_day',
  ABSENT: 'absent',
} as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[keyof typeof ATTENDANCE_STATUSES];

export const DEFAULT_LEAVE_TYPES = [
  {
    name: 'Annual Leave',
    code: 'ANNUAL',
    defaultAllocation: 18,
    color: '#3b82f6',
    isPaid: true,
    requiresApproval: true,
  },
  {
    name: 'Sick Leave',
    code: 'SICK',
    defaultAllocation: 10,
    color: '#ef4444',
    isPaid: true,
    requiresApproval: true,
  },
  {
    name: 'Personal Leave',
    code: 'PERSONAL',
    defaultAllocation: 6,
    color: '#8b5cf6',
    isPaid: true,
    requiresApproval: true,
  },
  {
    name: 'Unpaid Leave',
    code: 'UNPAID',
    defaultAllocation: 30,
    color: '#6b7280',
    isPaid: false,
    requiresApproval: true,
  },
] as const;
