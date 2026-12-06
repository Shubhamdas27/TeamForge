import { z } from 'zod';
import { ALL_PERMISSIONS, type Permission } from '../constants/permissions.js';
import { paginationQuerySchema } from './pagination.js';

const permissionEnumSchema = z.enum(ALL_PERMISSIONS as [Permission, ...Permission[]]);

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional(),
  permissions: z.array(permissionEnumSchema).min(1, 'At least one permission is required'),
});

export const updateRoleSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().max(240).nullable().optional(),
    permissions: z.array(permissionEnumSchema).min(1).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const roleIdParamSchema = z.object({
  id: z.string().uuid('Invalid role ID'),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email address is required'),
  roleId: z.string().uuid('Valid role ID is required'),
});

export const updateMemberRoleSchema = z.object({
  roleId: z.string().uuid('Valid role ID is required'),
});

export const memberIdParamSchema = z.object({
  id: z.string().uuid('Invalid member ID'),
});

export const inviteIdParamSchema = z.object({
  id: z.string().uuid('Invalid invite ID'),
});

export const memberListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(120).optional(),
});

export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type RoleIdParam = z.infer<typeof roleIdParamSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type MemberIdParam = z.infer<typeof memberIdParamSchema>;
export type InviteIdParam = z.infer<typeof inviteIdParamSchema>;
export type MemberListQueryInput = z.infer<typeof memberListQuerySchema>;
