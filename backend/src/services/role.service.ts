import {
  INVITE_STATUSES,
  SYSTEM_ROLES,
  type CreateRoleInput,
  type RoleWithCountDto,
  type UpdateRoleInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { toRoleWithCountDto } from './mappers.js';

export async function listRoles(workspaceId: string): Promise<RoleWithCountDto[]> {
  const roles = await prisma.role.findMany({
    where: { workspaceId, deletedAt: null },
    include: {
      _count: {
        select: {
          members: {
            where: { deletedAt: null },
          },
        },
      },
    },
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
  });

  return roles.map((role) => toRoleWithCountDto(role, role._count.members));
}

export async function getRoleById(workspaceId: string, roleId: string): Promise<RoleWithCountDto> {
  const role = await prisma.role.findFirst({
    where: { id: roleId, workspaceId, deletedAt: null },
    include: {
      _count: {
        select: {
          members: {
            where: { deletedAt: null },
          },
        },
      },
    },
  });

  if (!role) {
    throw new NotFoundError('Role not found');
  }

  return toRoleWithCountDto(role, role._count.members);
}

export async function createRole(
  workspaceId: string,
  input: CreateRoleInput,
): Promise<RoleWithCountDto> {
  const duplicate = await prisma.role.findFirst({
    where: {
      workspaceId,
      name: { equals: input.name, mode: 'insensitive' },
      deletedAt: null,
    },
  });

  if (duplicate) {
    throw new ConflictError(`Role "${input.name}" already exists in this workspace`);
  }

  const uniquePermissions = [...new Set(input.permissions)];
  const created = await prisma.role.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      isSystem: false,
      permissions: uniquePermissions,
    },
  });

  return toRoleWithCountDto(created, 0);
}

export async function updateRole(
  workspaceId: string,
  roleId: string,
  input: UpdateRoleInput,
): Promise<RoleWithCountDto> {
  const existing = await prisma.role.findFirst({
    where: { id: roleId, workspaceId, deletedAt: null },
  });

  if (!existing) {
    throw new NotFoundError('Role not found');
  }

  if (existing.name === SYSTEM_ROLES.SUPER_ADMIN) {
    throw new ForbiddenError('The super_admin role cannot be modified');
  }

  if (existing.isSystem && input.name !== undefined && input.name !== existing.name) {
    throw new ForbiddenError('System role names cannot be changed');
  }

  if (input.name !== undefined && input.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await prisma.role.findFirst({
      where: {
        workspaceId,
        name: { equals: input.name, mode: 'insensitive' },
        deletedAt: null,
        id: { not: roleId },
      },
    });
    if (duplicate) {
      throw new ConflictError(`Role "${input.name}" already exists in this workspace`);
    }
  }

  const updated = await prisma.role.update({
    where: { id: roleId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.permissions !== undefined ? { permissions: [...new Set(input.permissions)] } : {}),
    },
    include: {
      _count: {
        select: {
          members: {
            where: { deletedAt: null },
          },
        },
      },
    },
  });

  return toRoleWithCountDto(updated, updated._count.members);
}

export async function deleteRole(workspaceId: string, roleId: string): Promise<void> {
  const existing = await prisma.role.findFirst({
    where: { id: roleId, workspaceId, deletedAt: null },
    include: {
      _count: {
        select: {
          members: {
            where: { deletedAt: null },
          },
          invites: {
            where: { status: INVITE_STATUSES.PENDING },
          },
        },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError('Role not found');
  }

  if (existing.isSystem) {
    throw new ForbiddenError('System roles cannot be deleted');
  }

  if (existing._count.members > 0) {
    throw new ConflictError('Reassign all active members before deleting this role');
  }

  if (existing._count.invites > 0) {
    throw new ConflictError('Revoke or reassign pending invites using this role before deleting');
  }

  // Suffix soft-deleted name so future custom roles can reuse the original name
  const archivedName = `${existing.name.slice(0, 42)}__del_${existing.id.slice(0, 8)}`;

  await prisma.role.update({
    where: { id: roleId },
    data: {
      deletedAt: new Date(),
      name: archivedName,
    },
  });
}
