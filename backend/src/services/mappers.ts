import {
  ALL_PERMISSIONS,
  type InviteStatus,
  type MemberDetailDto,
  type MemberDto,
  type MemberTeamSummaryDto,
  type Permission,
  type RoleDto,
  type RoleWithCountDto,
  type TeamDto,
  type TeamMemberDto,
  type TeamSummaryDto,
  type UserDto,
  type WorkspaceInviteDto,
} from '../shared/index.js';
import { type Role, type Team, type User, type WorkspaceInvite } from '@prisma/client';

const VALID_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

export function parseRolePermissions(raw: unknown): Permission[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(
    (entry): entry is Permission => typeof entry === 'string' && VALID_PERMISSION_SET.has(entry),
  );
}

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    clerkId: user.clerkId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function toRoleDto(role: Role): RoleDto {
  return {
    id: role.id,
    workspaceId: role.workspaceId,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    permissions: parseRolePermissions(role.permissions),
    createdAt: role.createdAt.toISOString(),
    updatedAt: role.updatedAt.toISOString(),
  };
}

export function toRoleWithCountDto(role: Role, memberCount: number): RoleWithCountDto {
  return {
    ...toRoleDto(role),
    memberCount,
  };
}

export function toTeamDto(team: Team): TeamDto {
  return {
    id: team.id,
    workspaceId: team.workspaceId,
    name: team.name,
    description: team.description,
    parentTeamId: team.parentTeamId,
    createdAt: team.createdAt.toISOString(),
    updatedAt: team.updatedAt.toISOString(),
  };
}

export function toTeamSummaryDto(team: Team, memberCount: number): TeamSummaryDto {
  return {
    ...toTeamDto(team),
    memberCount,
  };
}

export interface MemberRecordWithRelations {
  id: string;
  workspaceId: string;
  userId: string;
  roleId: string;
  joinedAt: Date;
  user: User;
  role: Role;
  teamMemberships?: Array<{
    team: Pick<Team, 'id' | 'name' | 'parentTeamId' | 'deletedAt'>;
  }>;
}

export function toMemberDto(member: MemberRecordWithRelations): MemberDto {
  return {
    id: member.id,
    workspaceId: member.workspaceId,
    userId: member.userId,
    roleId: member.roleId,
    joinedAt: member.joinedAt.toISOString(),
    user: toUserDto(member.user),
    role: toRoleDto(member.role),
  };
}

export function toMemberDetailDto(member: MemberRecordWithRelations): MemberDetailDto {
  const teams: MemberTeamSummaryDto[] = (member.teamMemberships ?? [])
    .filter((tm) => tm.team.deletedAt === null)
    .map((tm) => ({
      id: tm.team.id,
      name: tm.team.name,
      parentTeamId: tm.team.parentTeamId,
    }));

  return {
    id: member.id,
    workspaceId: member.workspaceId,
    userId: member.userId,
    roleId: member.roleId,
    joinedAt: member.joinedAt.toISOString(),
    user: toUserDto(member.user),
    role: toRoleDto(member.role),
    teams,
  };
}

export interface TeamMemberRecordWithRelations {
  id: string;
  workspaceId: string;
  teamId: string;
  memberId: string;
  createdAt: Date;
  member: MemberRecordWithRelations;
}

export function toTeamMemberDto(record: TeamMemberRecordWithRelations): TeamMemberDto {
  return {
    id: record.id,
    workspaceId: record.workspaceId,
    teamId: record.teamId,
    memberId: record.memberId,
    createdAt: record.createdAt.toISOString(),
    member: toMemberDto(record.member),
  };
}

export function toWorkspaceInviteDto(
  invite: WorkspaceInvite & { role: Pick<Role, 'name'> },
): WorkspaceInviteDto {
  return {
    id: invite.id,
    workspaceId: invite.workspaceId,
    email: invite.email,
    roleId: invite.roleId,
    roleName: invite.role.name,
    status: invite.status as InviteStatus,
    expiresAt: invite.expiresAt.toISOString(),
    createdAt: invite.createdAt.toISOString(),
  };
}
