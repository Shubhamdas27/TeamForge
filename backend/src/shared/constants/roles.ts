export const SYSTEM_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  MEMBER: 'member',
  VIEWER: 'viewer',
} as const;

export type SystemRole = (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES];

export const WORKSPACE_PLANS = {
  FREE: 'free',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export type WorkspacePlan = (typeof WORKSPACE_PLANS)[keyof typeof WORKSPACE_PLANS];

export const INVITE_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REVOKED: 'revoked',
} as const;

export type InviteStatus = (typeof INVITE_STATUSES)[keyof typeof INVITE_STATUSES];

export const CHANNEL_TYPES = {
  PUBLIC: 'public',
  PRIVATE: 'private',
  DM: 'dm',
  GROUP_DM: 'group_dm',
} as const;

export type ChannelType = (typeof CHANNEL_TYPES)[keyof typeof CHANNEL_TYPES];
