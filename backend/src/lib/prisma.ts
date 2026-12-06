import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

const globalForPrisma = globalThis as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

const TENANT_MODELS = new Set([
  'Role',
  'Member',
  'Team',
  'TeamMember',
  'WorkspaceInvite',
  'Channel',
  'ChannelMember',
  'Message',
  'MessageReaction',
  'LeaveType',
  'LeaveBalance',
  'LeaveRequest',
  'Holiday',
  'Attendance',
  'Payroll',
  'ReviewCycle',
  'Review',
  'OnboardingChecklist',
  'ChecklistItem',
  'PipelineStage',
  'CustomField',
  'LeadScoringRule',
  'Lead',
  'LeadActivity',
  'Template',
  'Page',
  'PageVersion',
  'Comment',
  'Notification',
  'NotificationPreference',
  'PushSubscription',
  'GoogleCalendarConnection',
  'Subscription',
  'Feedback',
]);
const SOFT_DELETE_MODELS = new Set([
  'Role',
  'Member',
  'Team',
  'Channel',
  'Message',
  'LeaveType',
  'LeaveRequest',
  'Holiday',
  'Payroll',
  'ReviewCycle',
  'Review',
  'OnboardingChecklist',
  'PipelineStage',
  'CustomField',
  'LeadScoringRule',
  'Lead',
  'Template',
  'Page',
  'Comment',
]);

function attachTenantWhere(
  args: Record<string, unknown>,
  model: string,
  workspaceId: string,
): void {
  const existingWhere = (args['where'] as Record<string, unknown> | undefined) ?? {};
  const merged: Record<string, unknown> = {
    ...existingWhere,
    workspaceId,
  };

  if (SOFT_DELETE_MODELS.has(model) && !('deletedAt' in existingWhere)) {
    merged['deletedAt'] = null;
  }

  args['where'] = merged;
}

export function createTenantPrisma(workspaceId: string, client: PrismaClient = prisma) {
  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_MODELS.has(model)) {
            return query(args);
          }

          const mutableArgs = { ...(args as Record<string, unknown>) };

          if (
            operation === 'findMany' ||
            operation === 'findFirst' ||
            operation === 'findFirstOrThrow' ||
            operation === 'count' ||
            operation === 'updateMany' ||
            operation === 'deleteMany' ||
            operation === 'aggregate' ||
            operation === 'groupBy'
          ) {
            attachTenantWhere(mutableArgs, model, workspaceId);
          } else if (operation === 'create') {
            const data = (mutableArgs['data'] as Record<string, unknown> | undefined) ?? {};
            mutableArgs['data'] = { ...data, workspaceId };
          } else if (operation === 'createMany') {
            const rawData = mutableArgs['data'];
            if (Array.isArray(rawData)) {
              mutableArgs['data'] = rawData.map((row) => ({
                ...(row as Record<string, unknown>),
                workspaceId,
              }));
            }
          } else if (
            operation === 'findUnique' ||
            operation === 'findUniqueOrThrow' ||
            operation === 'update' ||
            operation === 'delete' ||
            operation === 'upsert'
          ) {
            attachTenantWhere(mutableArgs, model, workspaceId);
          }

          return query(mutableArgs);
        },
      },
    },
  });
}

export type TenantPrismaClient = ReturnType<typeof createTenantPrisma>;

export async function pingDatabase(): Promise<'connected' | 'disconnected' | 'unconfigured'> {
  if (!env.DATABASE_URL) {
    return 'unconfigured';
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch {
    return 'disconnected';
  }
}
