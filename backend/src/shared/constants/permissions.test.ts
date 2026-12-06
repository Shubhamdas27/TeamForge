import { describe, expect, it } from 'vitest';
import { ALL_PERMISSIONS, DEFAULT_ROLE_PERMISSIONS, PERMISSIONS } from './permissions.js';
import { SYSTEM_ROLES } from './roles.js';

describe('permissions constants', () => {
  it('should grant super admin all permissions', () => {
    expect(DEFAULT_ROLE_PERMISSIONS[SYSTEM_ROLES.SUPER_ADMIN]).toEqual(ALL_PERMISSIONS);
  });

  it('should restrict admin from deleting workspace', () => {
    expect(DEFAULT_ROLE_PERMISSIONS[SYSTEM_ROLES.ADMIN]).not.toContain(
      PERMISSIONS.WORKSPACE_DELETE,
    );
  });

  it('should keep viewer read-only across modules', () => {
    const viewerPerms = DEFAULT_ROLE_PERMISSIONS[SYSTEM_ROLES.VIEWER];
    expect(viewerPerms).not.toContain(PERMISSIONS.CHAT_WRITE);
    expect(viewerPerms).not.toContain(PERMISSIONS.LEADS_WRITE);
    expect(viewerPerms).not.toContain(PERMISSIONS.KB_WRITE);
  });
});
