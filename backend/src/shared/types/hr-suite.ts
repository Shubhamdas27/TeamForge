import type {
  OnboardingStatus,
  PayFrequency,
  ReviewCycleStatus,
  ReviewSubmissionStatus,
  ReviewType,
} from '../constants/hr-suite.js';
import type { HrPersonDto } from './hr.js';

export interface PayrollLineItemDto {
  label: string;
  amount: number;
}

export interface PayrollDto {
  id: string;
  workspaceId: string;
  memberId: string;
  member: HrPersonDto;
  baseSalary: number;
  currency: string;
  payFrequency: PayFrequency;
  allowances: PayrollLineItemDto[];
  deductions: PayrollLineItemDto[];
  netPay: number;
  bankLast4: string | null;
  effectiveDate: string;
  notes: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewCycleDto {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string;
  status: ReviewCycleStatus;
  totalReviews: number;
  submittedReviews: number;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDto {
  id: string;
  workspaceId: string;
  cycleId: string;
  cycleName: string;
  revieweeId: string;
  reviewee: HrPersonDto;
  reviewerId: string | null;
  reviewer: HrPersonDto | null;
  reviewType: ReviewType;
  status: ReviewSubmissionStatus;
  rating: number | null;
  strengths: string | null;
  improvements: string | null;
  summary: string | null;
  isAnonymous: boolean;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review360SummaryDto {
  cycleId: string;
  cycleName: string;
  revieweeId: string;
  reviewee: HrPersonDto;
  overallAverageRating: number | null;
  selfRating: number | null;
  managerAverageRating: number | null;
  peerAverageRating: number | null;
  totalSubmitted: number;
  peerCount: number;
  reviews: ReviewDto[];
}

export interface ChecklistItemDto {
  id: string;
  workspaceId: string;
  checklistId: string;
  title: string;
  description: string | null;
  category: string | null;
  sortOrder: number;
  dueDaysOffset: number;
  isCompleted: boolean;
  completedAt: string | null;
  completedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingChecklistDto {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  isTemplate: boolean;
  memberId: string | null;
  member: HrPersonDto | null;
  status: OnboardingStatus;
  assignedById: string | null;
  startDate: string | null;
  completedCount: number;
  totalCount: number;
  completionPercentage: number;
  items: ChecklistItemDto[];
  createdAt: string;
  updatedAt: string;
}
