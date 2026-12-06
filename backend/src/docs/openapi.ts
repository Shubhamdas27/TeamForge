import { type z } from 'zod';
import {
  addChannelMemberSchema,
  createChannelSchema,
  createCheckoutSessionSchema,
  createCustomFieldSchema,
  createFeedbackSchema,
  createLeadActivitySchema,
  createLeadSchema,
  createLeaveRequestSchema,
  createNotificationSchema,
  createPageSchema,
  createPortalSessionSchema,
  createRoleSchema,
  createTeamSchema,
  createWorkspaceSchema,
  dashboardStatsQuerySchema,
  inviteMemberSchema,
  moveLeadStageSchema,
  paginationQuerySchema,
  registerPushSubscriptionSchema,
  reviewLeaveRequestSchema,
  transitionPageStatusSchema,
  updateDashboardWidgetsSchema,
  updateNotificationPreferencesSchema,
  updateWorkspaceSchema,
} from '../shared/index.js';
import { zodToOpenApiSchema, type OpenApiSchemaObject } from './zod-to-openapi.js';

interface EndpointDocSpec {
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  path: string;
  tag: string;
  summary: string;
  requiresAuth?: boolean;
  requiresTenant?: boolean;
  requestBodySchema?: z.ZodTypeAny;
  querySchema?: z.ZodTypeAny;
  responses: Record<string, string>;
}

const ENDPOINT_CATALOG: readonly EndpointDocSpec[] = [
  {
    method: 'get',
    path: '/api/v1/health',
    tag: 'System',
    summary: 'Health check with PostgreSQL and Redis status',
    requiresAuth: false,
    requiresTenant: false,
    responses: { '200': 'Service health payload' },
  },
  {
    method: 'get',
    path: '/api/v1/workspaces',
    tag: 'Workspaces',
    summary: 'List workspaces the authenticated user belongs to',
    requiresAuth: true,
    requiresTenant: false,
    responses: { '200': 'Array of workspace summaries' },
  },
  {
    method: 'post',
    path: '/api/v1/workspaces',
    tag: 'Workspaces',
    summary: 'Create a new multi-tenant workspace',
    requiresAuth: true,
    requiresTenant: false,
    requestBodySchema: createWorkspaceSchema,
    responses: { '201': 'Created workspace + owner membership' },
  },
  {
    method: 'patch',
    path: '/api/v1/workspaces/current',
    tag: 'Workspaces',
    summary: 'Update active workspace settings (name, logo, timezone)',
    requestBodySchema: updateWorkspaceSchema,
    responses: { '200': 'Updated workspace record' },
  },
  {
    method: 'post',
    path: '/api/v1/members/invite',
    tag: 'Members & RBAC',
    summary: 'Invite a new member to the workspace (enforces plan member quota)',
    requestBodySchema: inviteMemberSchema,
    responses: { '201': 'Invite created', '402': 'PLAN_LIMIT_REACHED quota exceeded' },
  },
  {
    method: 'post',
    path: '/api/v1/teams',
    tag: 'Members & RBAC',
    summary: 'Create a team inside the workspace',
    requestBodySchema: createTeamSchema,
    responses: { '201': 'Created team' },
  },
  {
    method: 'post',
    path: '/api/v1/roles',
    tag: 'Members & RBAC',
    summary: 'Create a custom role with granular permission set',
    requestBodySchema: createRoleSchema,
    responses: { '201': 'Created custom role' },
  },
  {
    method: 'get',
    path: '/api/v1/channels',
    tag: 'Team Chat',
    summary: 'List workspace channels and unread counts',
    querySchema: paginationQuerySchema,
    responses: { '200': 'Paginated channel list' },
  },
  {
    method: 'post',
    path: '/api/v1/channels',
    tag: 'Team Chat',
    summary: 'Create a public or private channel (enforces plan channel quota)',
    requestBodySchema: createChannelSchema,
    responses: { '201': 'Created channel', '402': 'PLAN_LIMIT_REACHED quota exceeded' },
  },
  {
    method: 'post',
    path: '/api/v1/channels/{id}/members',
    tag: 'Team Chat',
    summary: 'Add a workspace member to a channel',
    requestBodySchema: addChannelMemberSchema,
    responses: { '200': 'Updated channel membership' },
  },
  {
    method: 'post',
    path: '/api/v1/leaves',
    tag: 'HR Portal',
    summary: 'Submit a leave request',
    requestBodySchema: createLeaveRequestSchema,
    responses: { '201': 'Leave request submitted' },
  },
  {
    method: 'patch',
    path: '/api/v1/leaves/{id}/review',
    tag: 'HR Portal',
    summary: 'Approve or reject a pending leave request',
    requestBodySchema: reviewLeaveRequestSchema,
    responses: { '200': 'Leave request updated' },
  },
  {
    method: 'post',
    path: '/api/v1/leads',
    tag: 'CRM Leads',
    summary: 'Create a CRM pipeline lead (enforces plan lead quota)',
    requestBodySchema: createLeadSchema,
    responses: { '201': 'Lead created', '402': 'PLAN_LIMIT_REACHED quota exceeded' },
  },
  {
    method: 'patch',
    path: '/api/v1/leads/{id}/stage',
    tag: 'CRM Leads',
    summary: 'Move lead to another Kanban pipeline stage',
    requestBodySchema: moveLeadStageSchema,
    responses: { '200': 'Lead stage updated' },
  },
  {
    method: 'post',
    path: '/api/v1/leads/{id}/activities',
    tag: 'CRM Leads',
    summary: 'Log a note, call, or meeting activity on a lead',
    requestBodySchema: createLeadActivitySchema,
    responses: { '201': 'Lead activity recorded' },
  },
  {
    method: 'post',
    path: '/api/v1/leads/custom-fields',
    tag: 'CRM Leads',
    summary: 'Define a custom CRM field for the workspace',
    requestBodySchema: createCustomFieldSchema,
    responses: { '201': 'Custom field created' },
  },
  {
    method: 'post',
    path: '/api/v1/pages',
    tag: 'Knowledge Base',
    summary: 'Create a wiki page (enforces plan page quota)',
    requestBodySchema: createPageSchema,
    responses: { '201': 'Page created', '402': 'PLAN_LIMIT_REACHED quota exceeded' },
  },
  {
    method: 'patch',
    path: '/api/v1/pages/{id}/publish',
    tag: 'Knowledge Base',
    summary: 'Transition page workflow status (draft, review, published)',
    requestBodySchema: transitionPageStatusSchema,
    responses: { '200': 'Page workflow updated' },
  },
  {
    method: 'get',
    path: '/api/v1/dashboard/stats',
    tag: 'Analytics Dashboard',
    summary: 'Get role-scoped KPI stats and time-series metrics',
    querySchema: dashboardStatsQuerySchema,
    responses: { '200': 'Dashboard metrics response' },
  },
  {
    method: 'put',
    path: '/api/v1/dashboard/widgets',
    tag: 'Analytics Dashboard',
    summary: 'Save workspace dashboard widget visibility and ordering policy',
    requestBodySchema: updateDashboardWidgetsSchema,
    responses: { '200': 'Updated widget preferences' },
  },
  {
    method: 'post',
    path: '/api/v1/notifications',
    tag: 'Notifications',
    summary: 'Broadcast an in-app notification to a workspace or member',
    requestBodySchema: createNotificationSchema,
    responses: { '201': 'Notification created' },
  },
  {
    method: 'put',
    path: '/api/v1/notifications/preferences',
    tag: 'Notifications',
    summary: 'Update per-event notification channel preferences',
    requestBodySchema: updateNotificationPreferencesSchema,
    responses: { '200': 'Preferences saved' },
  },
  {
    method: 'post',
    path: '/api/v1/notifications/push/subscribe',
    tag: 'Notifications',
    summary: 'Register browser Web Push VAPID subscription',
    requestBodySchema: registerPushSubscriptionSchema,
    responses: { '201': 'Push subscription registered' },
  },
  {
    method: 'get',
    path: '/api/v1/billing/subscription',
    tag: 'Billing',
    summary: 'Get workspace subscription tier, usage quotas, plans, and invoice history',
    responses: { '200': 'Workspace subscription payload' },
  },
  {
    method: 'post',
    path: '/api/v1/billing/checkout',
    tag: 'Billing',
    summary:
      'Start Stripe Checkout session (or local demo tier switch when Stripe is unconfigured)',
    requestBodySchema: createCheckoutSessionSchema,
    responses: { '200': 'Checkout session URL or demo activation confirmation' },
  },
  {
    method: 'post',
    path: '/api/v1/billing/portal',
    tag: 'Billing',
    summary: 'Create a Stripe Customer Billing Portal session URL',
    requestBodySchema: createPortalSessionSchema,
    responses: { '200': 'Stripe Customer Portal session payload' },
  },
  {
    method: 'post',
    path: '/api/v1/billing/webhook',
    tag: 'Billing',
    summary: 'Receive and verify Stripe subscription lifecycle webhooks',
    requiresAuth: false,
    requiresTenant: false,
    responses: { '200': 'Webhook processed', '400': 'Invalid Stripe signature' },
  },
  {
    method: 'post',
    path: '/api/v1/feedback',
    tag: 'Feedback',
    summary: 'Submit product feedback or feature request for roadmap triage',
    requestBodySchema: createFeedbackSchema,
    responses: { '201': 'Feedback entry stored' },
  },
];

function buildQueryParameters(querySchema?: z.ZodTypeAny): OpenApiSchemaObject[] {
  if (!querySchema) {
    return [];
  }
  const schemaObj = zodToOpenApiSchema(querySchema);
  const properties =
    (schemaObj['properties'] as Record<string, OpenApiSchemaObject> | undefined) ?? {};
  const requiredSet = new Set(
    Array.isArray(schemaObj['required']) ? (schemaObj['required'] as string[]) : [],
  );

  return Object.entries(properties).map(([name, propSchema]) => ({
    name,
    in: 'query',
    required: requiredSet.has(name),
    schema: propSchema,
  }));
}

export function buildOpenApiSpec(serverUrl = 'http://localhost:4000'): Record<string, unknown> {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const endpoint of ENDPOINT_CATALOG) {
    const parameters: OpenApiSchemaObject[] = [];
    if (endpoint.requiresTenant !== false) {
      parameters.push({
        name: 'x-workspace-id',
        in: 'header',
        required: true,
        schema: { type: 'string', format: 'uuid' },
        description: 'Active workspace UUID for tenant isolation',
      });
    }
    parameters.push(...buildQueryParameters(endpoint.querySchema));

    const responses: Record<string, unknown> = {};
    for (const [statusCode, description] of Object.entries(endpoint.responses)) {
      responses[statusCode] = { description };
    }

    const operation: Record<string, unknown> = {
      tags: [endpoint.tag],
      summary: endpoint.summary,
      ...(endpoint.requiresAuth === false ? {} : { security: [{ BearerAuth: [] }] }),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(endpoint.requestBodySchema
        ? {
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: zodToOpenApiSchema(endpoint.requestBodySchema),
                },
              },
            },
          }
        : {}),
      responses,
    };

    const existingPath = paths[endpoint.path] ?? {};
    existingPath[endpoint.method] = operation;
    paths[endpoint.path] = existingPath;
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'TeamForge API v1',
      version: '1.0.0',
      description:
        'Multi-tenant SaaS workspace platform API specification generated directly from TeamForge shared Zod validators.',
    },
    servers: [{ url: serverUrl }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Clerk session JWT token',
        },
      },
    },
    paths,
  };
}
