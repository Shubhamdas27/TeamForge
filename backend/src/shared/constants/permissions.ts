import { SYSTEM_ROLES, type SystemRole } from './roles.js';

export const PERMISSIONS = {
  WORKSPACE_READ: 'workspace:read',
  WORKSPACE_UPDATE: 'workspace:update',
  WORKSPACE_DELETE: 'workspace:delete',
  WORKSPACE_BILLING: 'workspace:billing',
  MEMBERS_READ: 'members:read',
  MEMBERS_INVITE: 'members:invite',
  MEMBERS_MANAGE: 'members:manage',
  TEAMS_READ: 'teams:read',
  TEAMS_MANAGE: 'teams:manage',
  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',
  CHAT_READ: 'chat:read',
  CHAT_WRITE: 'chat:write',
  CHAT_MODERATE: 'chat:moderate',
  HR_READ_SELF: 'hr:read_self',
  HR_READ_TEAM: 'hr:read_team',
  HR_READ_ALL: 'hr:read_all',
  HR_APPROVE_LEAVE: 'hr:approve_leave',
  HR_MANAGE: 'hr:manage',
  LEADS_READ: 'leads:read',
  LEADS_WRITE: 'leads:write',
  LEADS_MANAGE: 'leads:manage',
  KB_READ: 'kb:read',
  KB_WRITE: 'kb:write',
  KB_PUBLISH: 'kb:publish',
  DASHBOARD_SELF: 'dashboard:self',
  DASHBOARD_TEAM: 'dashboard:team',
  DASHBOARD_ALL: 'dashboard:all',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

export interface PermissionMetaItem {
  key: Permission;
  label: string;
  description: string;
}

export interface PermissionGroupMeta {
  id: string;
  label: string;
  permissions: readonly PermissionMetaItem[];
}

export const PERMISSION_GROUPS: readonly PermissionGroupMeta[] = [
  {
    id: 'workspace',
    label: 'Workspace & Billing',
    permissions: [
      {
        key: PERMISSIONS.WORKSPACE_READ,
        label: 'View workspace',
        description: 'Access workspace overview and settings',
      },
      {
        key: PERMISSIONS.WORKSPACE_UPDATE,
        label: 'Update workspace',
        description: 'Edit workspace name, logo, and timezone',
      },
      {
        key: PERMISSIONS.WORKSPACE_DELETE,
        label: 'Delete workspace',
        description: 'Soft-delete the entire workspace',
      },
      {
        key: PERMISSIONS.WORKSPACE_BILLING,
        label: 'Manage billing',
        description: 'View and modify plan subscriptions',
      },
    ],
  },
  {
    id: 'members',
    label: 'Members & Invites',
    permissions: [
      {
        key: PERMISSIONS.MEMBERS_READ,
        label: 'View members',
        description: 'Browse directory and member profiles',
      },
      {
        key: PERMISSIONS.MEMBERS_INVITE,
        label: 'Invite members',
        description: 'Send email invitations to the workspace',
      },
      {
        key: PERMISSIONS.MEMBERS_MANAGE,
        label: 'Manage members',
        description: 'Change member roles, revoke invites, or remove members',
      },
    ],
  },
  {
    id: 'teams',
    label: 'Team Hierarchy',
    permissions: [
      {
        key: PERMISSIONS.TEAMS_READ,
        label: 'View teams',
        description: 'View org hierarchy tree and team rosters',
      },
      {
        key: PERMISSIONS.TEAMS_MANAGE,
        label: 'Manage teams',
        description: 'Create, nest, rename, delete teams and assign members',
      },
    ],
  },
  {
    id: 'roles',
    label: 'Roles & Access',
    permissions: [
      {
        key: PERMISSIONS.ROLES_READ,
        label: 'View roles',
        description: 'Inspect workspace roles and permission matrix',
      },
      {
        key: PERMISSIONS.ROLES_MANAGE,
        label: 'Manage roles',
        description: 'Create, edit, and delete custom roles',
      },
    ],
  },
  {
    id: 'chat',
    label: 'Real-Time Chat',
    permissions: [
      {
        key: PERMISSIONS.CHAT_READ,
        label: 'Read messages',
        description: 'View accessible channels and messages',
      },
      {
        key: PERMISSIONS.CHAT_WRITE,
        label: 'Send messages',
        description: 'Post messages, replies, and reactions',
      },
      {
        key: PERMISSIONS.CHAT_MODERATE,
        label: 'Moderate chat',
        description: 'Pin/delete messages and archive channels',
      },
    ],
  },
  {
    id: 'hr',
    label: 'HR Portal',
    permissions: [
      {
        key: PERMISSIONS.HR_READ_SELF,
        label: 'View own HR',
        description: 'View personal leave balances and attendance',
      },
      {
        key: PERMISSIONS.HR_READ_TEAM,
        label: 'View team HR',
        description: 'View direct report leave and attendance',
      },
      {
        key: PERMISSIONS.HR_READ_ALL,
        label: 'View all HR',
        description: 'Access workspace-wide HR records',
      },
      {
        key: PERMISSIONS.HR_APPROVE_LEAVE,
        label: 'Approve leaves',
        description: 'Approve or reject leave requests',
      },
      {
        key: PERMISSIONS.HR_MANAGE,
        label: 'Manage HR settings',
        description: 'Configure leave types, holidays, and payroll',
      },
    ],
  },
  {
    id: 'leads',
    label: 'Leads Pipeline',
    permissions: [
      {
        key: PERMISSIONS.LEADS_READ,
        label: 'View leads',
        description: 'View leads Kanban board and details',
      },
      {
        key: PERMISSIONS.LEADS_WRITE,
        label: 'Edit leads',
        description: 'Create, update, and move leads across stages',
      },
      {
        key: PERMISSIONS.LEADS_MANAGE,
        label: 'Manage pipeline',
        description: 'Configure stages, scoring rules, and bulk imports',
      },
    ],
  },
  {
    id: 'kb',
    label: 'Knowledge Base',
    permissions: [
      {
        key: PERMISSIONS.KB_READ,
        label: 'Read pages',
        description: 'View published wiki pages and announcements',
      },
      {
        key: PERMISSIONS.KB_WRITE,
        label: 'Edit pages',
        description: 'Author drafts and comment on wiki pages',
      },
      {
        key: PERMISSIONS.KB_PUBLISH,
        label: 'Publish pages',
        description: 'Approve, publish, and pin announcements',
      },
    ],
  },
  {
    id: 'dashboard',
    label: 'Dashboard & Analytics',
    permissions: [
      {
        key: PERMISSIONS.DASHBOARD_SELF,
        label: 'Personal dashboard',
        description: 'View personal metrics and activity',
      },
      {
        key: PERMISSIONS.DASHBOARD_TEAM,
        label: 'Team dashboard',
        description: 'View team-scoped analytics',
      },
      {
        key: PERMISSIONS.DASHBOARD_ALL,
        label: 'Workspace analytics',
        description: 'View full organization analytics',
      },
    ],
  },
] as const;

export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, readonly Permission[]> = {
  [SYSTEM_ROLES.SUPER_ADMIN]: ALL_PERMISSIONS,
  [SYSTEM_ROLES.ADMIN]: ALL_PERMISSIONS.filter((p) => p !== PERMISSIONS.WORKSPACE_DELETE),
  [SYSTEM_ROLES.MANAGER]: [
    PERMISSIONS.WORKSPACE_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.MEMBERS_INVITE,
    PERMISSIONS.TEAMS_READ,
    PERMISSIONS.TEAMS_MANAGE,
    PERMISSIONS.ROLES_READ,
    PERMISSIONS.CHAT_READ,
    PERMISSIONS.CHAT_WRITE,
    PERMISSIONS.CHAT_MODERATE,
    PERMISSIONS.HR_READ_SELF,
    PERMISSIONS.HR_READ_TEAM,
    PERMISSIONS.HR_APPROVE_LEAVE,
    PERMISSIONS.LEADS_READ,
    PERMISSIONS.LEADS_WRITE,
    PERMISSIONS.KB_READ,
    PERMISSIONS.KB_WRITE,
    PERMISSIONS.KB_PUBLISH,
    PERMISSIONS.DASHBOARD_SELF,
    PERMISSIONS.DASHBOARD_TEAM,
  ],
  [SYSTEM_ROLES.MEMBER]: [
    PERMISSIONS.WORKSPACE_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.TEAMS_READ,
    PERMISSIONS.ROLES_READ,
    PERMISSIONS.CHAT_READ,
    PERMISSIONS.CHAT_WRITE,
    PERMISSIONS.HR_READ_SELF,
    PERMISSIONS.LEADS_READ,
    PERMISSIONS.LEADS_WRITE,
    PERMISSIONS.KB_READ,
    PERMISSIONS.KB_WRITE,
    PERMISSIONS.DASHBOARD_SELF,
  ],
  [SYSTEM_ROLES.VIEWER]: [
    PERMISSIONS.WORKSPACE_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.TEAMS_READ,
    PERMISSIONS.CHAT_READ,
    PERMISSIONS.HR_READ_SELF,
    PERMISSIONS.KB_READ,
    PERMISSIONS.DASHBOARD_SELF,
  ],
};
