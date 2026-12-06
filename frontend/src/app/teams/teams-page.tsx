import { PERMISSIONS } from '@/shared';
import { FolderTree, Plus, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from '@/components/ui';
import { InviteMemberModal, TeamFormModal, TeamTreeNav } from '@/components/teams';
import {
  hasPermission,
  useCurrentMemberQuery,
  useMembersQuery,
  useRolesQuery,
  useTeamTreeQuery,
  useTeamsQuery,
} from '@/hooks';
import { useWorkspaceStore } from '@/stores';

export function TeamsPage() {
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const { data: currentMember } = useCurrentMemberQuery();
  const { data: teams = [], isLoading: loadingTeams } = useTeamsQuery();
  const { data: tree = [], isLoading: loadingTree } = useTeamTreeQuery();
  const { data: roles = [] } = useRolesQuery();
  const { data: membersResult } = useMembersQuery('', 1, 1);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const canManageTeams = hasPermission(currentMember?.permissions, PERMISSIONS.TEAMS_MANAGE);
  const canInviteMembers = hasPermission(currentMember?.permissions, PERMISSIONS.MEMBERS_INVITE);

  const rootTeamCount = teams.filter((team) => team.parentTeamId === null).length;
  const totalMembers = membersResult?.meta.total ?? 0;

  if (!activeWorkspaceId) {
    return (
      <EmptyState
        icon={<FolderTree className="h-10 w-10" />}
        title="No workspace selected"
        description="Create or select a workspace before managing teams and roles."
        action={
          <Link to="/workspaces/new">
            <Button>Create Workspace</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Teams & Hierarchy</h2>
          <p className="text-sm text-text-secondary">
            Build nested departments, teams, and sub-teams across your organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/members">
            <Button variant="secondary" size="md">
              <Users className="h-4 w-4" />
              Directory
            </Button>
          </Link>
          {canInviteMembers && (
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setInviteModalOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" />
              Invite Member
            </Button>
          )}
          {canManageTeams && (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setCreateModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New Team
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Total Teams</CardTitle>
            <CardDescription>Active nodes across hierarchy</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-text-primary">{teams.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Root Departments</CardTitle>
            <CardDescription>Top-level teams</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-text-primary">{rootTeamCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workspace Members</CardTitle>
            <CardDescription>Active seats in organization</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <p className="text-2xl font-bold text-text-primary">{totalMembers}</p>
            <Badge variant="info">{roles.length} roles</Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Organization Tree</CardTitle>
              <CardDescription>
                Click any team to inspect members, sub-teams, and settings.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingTeams || loadingTree ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-3/4" />
            </div>
          ) : tree.length === 0 ? (
            <EmptyState
              icon={<FolderTree className="h-8 w-8" />}
              title="No teams yet"
              description="Create your first top-level team to start organizing your workspace."
              action={
                canManageTeams ? (
                  <Button
                    onClick={() => {
                      setCreateModalOpen(true);
                    }}
                  >
                    Create First Team
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <TeamTreeNav nodes={tree} />
          )}
        </CardContent>
      </Card>

      <TeamFormModal
        open={createModalOpen}
        onClose={() => {
          setCreateModalOpen(false);
        }}
        teams={teams}
      />

      <InviteMemberModal
        open={inviteModalOpen}
        onClose={() => {
          setInviteModalOpen(false);
        }}
        roles={roles}
      />
    </div>
  );
}
