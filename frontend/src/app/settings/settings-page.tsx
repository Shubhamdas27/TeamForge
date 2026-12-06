import { PERMISSIONS, type RoleWithCountDto } from '@/shared';
import { Bell, CreditCard, Monitor, Moon, Pencil, Plus, Shield, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BillingSettingsPanel } from '@/components/billing';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import { NotificationSettingsPanel } from '@/components/notifications';
import { RoleEditorModal } from '@/components/roles';
import {
  hasPermission,
  useCurrentMemberQuery,
  useDeleteRoleMutation,
  useRolesQuery,
} from '@/hooks';
import { useUiStore, useWorkspaceStore, type ThemeMode } from '@/stores';
import { cn } from '@/utils';

export interface SettingsPageProps {
  initialTab?: 'roles' | 'notifications' | 'billing';
}

export function SettingsPage({ initialTab = 'roles' }: SettingsPageProps) {
  const navigate = useNavigate();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);

  const { data: currentMember } = useCurrentMemberQuery();
  const { data: roles = [], isLoading } = useRolesQuery();
  const deleteRole = useDeleteRoleMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleWithCountDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canManageRoles = hasPermission(currentMember?.permissions, PERMISSIONS.ROLES_MANAGE);

  const handleOpenCreate = (): void => {
    setEditingRole(null);
    setErrorMessage(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (role: RoleWithCountDto): void => {
    setEditingRole(role);
    setErrorMessage(null);
    setModalOpen(true);
  };

  const handleDeleteRole = async (roleId: string): Promise<void> => {
    setErrorMessage(null);
    try {
      await deleteRole.mutateAsync(roleId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to delete role');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Workspace Settings</h2>
          <p className="text-sm text-text-secondary">
            Manage roles, access control, notification preferences, Web Push, and Google Calendar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/members">
            <Button variant="secondary">Manage Members</Button>
          </Link>
          {initialTab === 'roles' && canManageRoles && (
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              New Role
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={initialTab === 'roles'}
          onClick={() => {
            void navigate('/settings');
          }}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            initialTab === 'roles'
              ? 'bg-accent text-accent-foreground'
              : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
          )}
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Roles & Permissions</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={initialTab === 'notifications'}
          onClick={() => {
            void navigate('/settings/notifications');
          }}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            initialTab === 'notifications'
              ? 'bg-accent text-accent-foreground'
              : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
          )}
        >
          <Bell className="h-3.5 w-3.5" />
          <span>Notifications & Calendar</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={initialTab === 'billing'}
          onClick={() => {
            void navigate('/settings/billing');
          }}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            initialTab === 'billing'
              ? 'bg-accent text-accent-foreground'
              : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
          )}
        >
          <CreditCard className="h-3.5 w-3.5" />
          <span>Billing & Plans</span>
        </button>
      </div>

      {initialTab === 'notifications' ? (
        <NotificationSettingsPanel />
      ) : initialTab === 'billing' ? (
        <BillingSettingsPanel />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Appearance & Theme</CardTitle>
              <CardDescription>
                Choose dark, light, or sync automatically with your operating system preference.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'system', label: 'System (Auto)', icon: Monitor },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'light', label: 'Light', icon: Sun },
                ] as readonly { id: ThemeMode; label: string; icon: typeof Sun }[]
              ).map((option) => {
                const Icon = option.icon;
                return (
                  <Button
                    key={option.id}
                    variant={theme === option.id ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => {
                      setTheme(option.id);
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{option.label}</span>
                  </Button>
                );
              })}
            </CardContent>
          </Card>

          {activeWorkspace && (
            <Card>
              <CardHeader>
                <CardTitle>{activeWorkspace.name}</CardTitle>
                <CardDescription>
                  Slug: <span className="font-mono">/{activeWorkspace.slug}</span> • Timezone:{' '}
                  {activeWorkspace.timezone}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-2">
                <Badge variant="info">{activeWorkspace.plan}</Badge>
                {currentMember && (
                  <Badge variant="default">Your role: {currentMember.member.role.name}</Badge>
                )}
              </CardContent>
            </Card>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="rounded-md border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
            >
              {errorMessage}
            </p>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Roles & Permissions ({roles.length})</CardTitle>
              <CardDescription>
                System roles apply defaults across your workspace; custom roles tailor exact
                permissions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {roles.map((role) => (
                    <li
                      key={role.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-accent" />
                          <span className="font-semibold text-text-primary">{role.name}</span>
                          {role.isSystem && <Badge variant="default">System</Badge>}
                        </div>
                        {role.description && (
                          <p className="text-xs text-text-secondary">{role.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant="info">{role.permissions.length} permissions</Badge>
                        <Badge variant="default">{role.memberCount} members</Badge>
                        {canManageRoles && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                handleOpenEdit(role);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            {!role.isSystem && (
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete role ${role.name}`}
                                onClick={() => {
                                  void handleDeleteRole(role.id);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-danger" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <RoleEditorModal
            open={modalOpen}
            onClose={() => {
              setModalOpen(false);
            }}
            role={editingRole}
          />
        </>
      )}
    </div>
  );
}
