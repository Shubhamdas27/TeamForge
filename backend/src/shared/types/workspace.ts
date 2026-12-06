import { type Permission } from '../constants/permissions.js';
import { type InviteStatus, type WorkspacePlan } from '../constants/roles.js';

export interface UserDto {
  id: string;
  clerkId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  timezone: string;
  plan: WorkspacePlan;
  createdAt: string;
  updatedAt: string;
}

export interface RoleDto {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface RoleWithCountDto extends RoleDto {
  memberCount: number;
}

export interface TeamDto {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  parentTeamId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamSummaryDto extends TeamDto {
  memberCount: number;
}

export interface TeamTreeNodeDto extends TeamSummaryDto {
  children: TeamTreeNodeDto[];
}

export interface MemberTeamSummaryDto {
  id: string;
  name: string;
  parentTeamId: string | null;
}

export interface MemberDto {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  joinedAt: string;
  user?: UserDto;
  role?: RoleDto;
}

export interface MemberDetailDto extends MemberDto {
  user: UserDto;
  role: RoleDto;
  teams: MemberTeamSummaryDto[];
}

export interface TeamMemberDto {
  id: string;
  workspaceId: string;
  teamId: string;
  memberId: string;
  createdAt: string;
  member: MemberDto;
}

export interface TeamDetailDto extends TeamDto {
  parentTeam: Pick<TeamDto, 'id' | 'name'> | null;
  subTeams: TeamSummaryDto[];
  members: TeamMemberDto[];
}

export interface WorkspaceInviteDto {
  id: string;
  workspaceId: string;
  email: string;
  roleId: string;
  roleName: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface InviteMemberResultDto {
  kind: 'member' | 'invite';
  member?: MemberDetailDto;
  invite?: WorkspaceInviteDto;
}

export interface CurrentMemberContextDto {
  member: MemberDetailDto;
  permissions: Permission[];
}

export interface AuthContext {
  userId: string;
  clerkId: string;
  email: string;
}

export interface TenantContext {
  workspaceId: string;
  memberId: string;
  roleId: string;
  permissions: readonly Permission[];
}
