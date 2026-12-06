import {
  PERMISSION_GROUPS,
  SYSTEM_ROLES,
  createRoleSchema,
  updateRoleSchema,
  type Permission,
  type RoleWithCountDto,
} from '@/shared';
import { type SyntheticEvent, useEffect, useState } from 'react';
import { useCreateRoleMutation, useUpdateRoleMutation } from '@/hooks';
import { Badge, Button, Input, Modal } from '@/components/ui';

export interface RoleEditorModalProps {
  open: boolean;
  onClose: () => void;
  role?: RoleWithCountDto | null;
}

export function RoleEditorModal({ open, onClose, role = null }: RoleEditorModalProps) {
  const createRole = useCreateRoleMutation();
  const updateRole = useUpdateRoleMutation();

  const isEditing = Boolean(role);
  const isSuperAdmin = role?.name === SYSTEM_ROLES.SUPER_ADMIN;
  const isSystemRole = Boolean(role?.isSystem);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Set<Permission>>(() => new Set());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(role?.name ?? '');
      setDescription(role?.description ?? '');
      setSelectedPermissions(new Set(role?.permissions ?? []));
      setErrorMessage(null);
    }
  }, [open, role]);

  const togglePermission = (permission: Permission): void => {
    if (isSuperAdmin) {
      return;
    }
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) {
        next.delete(permission);
      } else {
        next.add(permission);
      }
      return next;
    });
  };

  const toggleGroup = (permissions: readonly Permission[]): void => {
    if (isSuperAdmin) {
      return;
    }
    setSelectedPermissions((prev) => {
      const next = new Set(prev);
      const allSelected = permissions.every((p) => next.has(p));
      for (const perm of permissions) {
        if (allSelected) {
          next.delete(perm);
        } else {
          next.add(perm);
        }
      }
      return next;
    });
  };

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);

    const permissionList = [...selectedPermissions];

    try {
      if (role) {
        const parsed = updateRoleSchema.safeParse({
          ...(isSystemRole ? {} : { name }),
          description: description.trim() || null,
          permissions: permissionList,
        });
        if (!parsed.success) {
          setErrorMessage(parsed.error.issues[0]?.message ?? 'Invalid role details');
          return;
        }
        await updateRole.mutateAsync({ roleId: role.id, input: parsed.data });
      } else {
        const parsed = createRoleSchema.safeParse({
          name,
          description: description.trim() || undefined,
          permissions: permissionList,
        });
        if (!parsed.success) {
          setErrorMessage(parsed.error.issues[0]?.message ?? 'Invalid role details');
          return;
        }
        await createRole.mutateAsync(parsed.data);
      }
      onClose();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to save role');
    }
  };

  const isPending = createRole.isPending || updateRole.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isEditing ? `Edit Role: ${role?.name ?? ''}` : 'Create Custom Role'}
      description="Configure role metadata and check permissions across modules."
    >
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="role-name" className="text-xs font-medium text-text-secondary">
              Role Name
            </label>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
              }}
              placeholder="Sales Lead"
              disabled={isSystemRole}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="role-desc" className="text-xs font-medium text-text-secondary">
              Description
            </label>
            <Input
              id="role-desc"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
              }}
              placeholder="Manages CRM leads and team members"
              disabled={isSuperAdmin}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-secondary">Permission Matrix</span>
            <Badge variant="info">{selectedPermissions.size} selected</Badge>
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto rounded-md border border-border bg-bg-primary p-3">
            {PERMISSION_GROUPS.map((group) => {
              const groupKeys = group.permissions.map((item) => item.key);
              const allChecked = groupKeys.every((k) => selectedPermissions.has(k));

              return (
                <div
                  key={group.id}
                  className="space-y-1.5 border-b border-border pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-primary">{group.label}</span>
                    {!isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleGroup(groupKeys);
                        }}
                        className="text-[11px] text-accent hover:underline"
                      >
                        {allChecked ? 'Clear group' : 'Select all'}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {group.permissions.map((perm) => (
                      <label
                        key={perm.key}
                        className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 text-xs hover:bg-bg-secondary"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermissions.has(perm.key)}
                          disabled={isSuperAdmin}
                          onChange={() => {
                            togglePermission(perm.key);
                          }}
                          className="mt-0.5 accent-accent"
                        />
                        <span>
                          <span className="block font-medium text-text-primary">{perm.label}</span>
                          <span className="block text-[11px] text-text-muted">
                            {perm.description}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-danger">
            {errorMessage}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          {!isSuperAdmin && (
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Role'}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
