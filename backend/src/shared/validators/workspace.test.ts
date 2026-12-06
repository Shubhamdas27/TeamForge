import { describe, expect, it } from 'vitest';
import { createWorkspaceSchema, updateWorkspaceSchema } from './workspace.js';

describe('workspace validators', () => {
  it('should validate a valid workspace payload and default timezone', () => {
    const parsed = createWorkspaceSchema.parse({
      name: 'Acme Corp',
      slug: 'acme-corp',
    });

    expect(parsed).toEqual({
      name: 'Acme Corp',
      slug: 'acme-corp',
      timezone: 'UTC',
    });
  });

  it('should reject invalid slugs', () => {
    const result = createWorkspaceSchema.safeParse({
      name: 'Acme Corp',
      slug: 'Acme Corp!',
    });

    expect(result.success).toBe(false);
  });

  it('should reject empty update payloads', () => {
    const result = updateWorkspaceSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
