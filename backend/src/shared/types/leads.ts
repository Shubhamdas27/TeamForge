import type {
  CustomFieldType,
  LeadActivityType,
  LeadScoringOperator,
  LeadSource,
  LeadStageColor,
} from '../constants/leads.js';
import type { HrPersonDto } from './hr.js';

export type LeadPersonDto = HrPersonDto;

export type CustomFieldValues = Record<string, string | number | boolean | null>;

export interface PipelineStageDto {
  id: string;
  workspaceId: string;
  name: string;
  slug: string;
  color: LeadStageColor;
  position: number;
  isDefault: boolean;
  isWon: boolean;
  isLost: boolean;
  leadCount?: number;
  totalValue?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomFieldDto {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  fieldType: CustomFieldType;
  options: string[];
  isRequired: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeadScoringRuleDto {
  id: string;
  workspaceId: string;
  name: string;
  field: string;
  operator: LeadScoringOperator;
  value: string | null;
  points: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivityDto {
  id: string;
  workspaceId: string;
  leadId: string;
  actorId: string | null;
  actor: LeadPersonDto | null;
  type: LeadActivityType;
  content: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface LeadDto {
  id: string;
  workspaceId: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  title: string | null;
  source: LeadSource;
  estimatedValue: number;
  currency: string;
  stageId: string;
  stageName: string;
  stageColor: LeadStageColor;
  position: number;
  assigneeId: string | null;
  assignee: LeadPersonDto | null;
  score: number;
  manualScoreOverride: number | null;
  customFields: CustomFieldValues;
  notes: string | null;
  stageEnteredAt: string;
  wonAt: string | null;
  lostAt: string | null;
  lostReason: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadDetailDto extends LeadDto {
  activities: LeadActivityDto[];
}

export interface LeadPipelineResponseDto {
  stages: PipelineStageDto[];
  leads: LeadDto[];
  customFields: CustomFieldDto[];
  totalLeads: number;
  totalPipelineValue: number;
}

export interface StageAnalyticsItemDto {
  stageId: string;
  stageName: string;
  stageColor: LeadStageColor;
  position: number;
  isWon: boolean;
  isLost: boolean;
  leadCount: number;
  totalValue: number;
  conversionRate: number;
  avgTimeHours: number;
}

export interface LeadSourceBreakdownDto {
  source: LeadSource;
  count: number;
  totalValue: number;
  wonCount: number;
}

export interface LeadAnalyticsDto {
  totalLeads: number;
  openLeads: number;
  wonLeads: number;
  lostLeads: number;
  winRate: number;
  totalPipelineValue: number;
  wonValue: number;
  avgLeadScore: number;
  stages: StageAnalyticsItemDto[];
  sources: LeadSourceBreakdownDto[];
}

export interface LeadImportErrorDto {
  row: number;
  reason: string;
}

export interface LeadImportResultDto {
  importedCount: number;
  skippedCount: number;
  errors: LeadImportErrorDto[];
  leads: LeadDto[];
}
