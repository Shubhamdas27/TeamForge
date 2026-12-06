import { z } from 'zod';

export const createTeamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional(),
  parentTeamId: z.string().uuid().nullable().optional(),
});

export const updateTeamSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    parentTeamId: z.string().uuid().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const teamIdParamSchema = z.object({
  id: z.string().uuid('Invalid team ID'),
});

export const addTeamMemberSchema = z.object({
  memberId: z.string().uuid('Invalid member ID'),
});

export const teamMemberParamsSchema = z.object({
  id: z.string().uuid('Invalid team ID'),
  memberId: z.string().uuid('Invalid member ID'),
});

export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;
export type TeamIdParam = z.infer<typeof teamIdParamSchema>;
export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>;
export type TeamMemberParams = z.infer<typeof teamMemberParamsSchema>;
