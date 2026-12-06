import { PERMISSIONS } from '@/shared';
import { Search, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Skeleton,
} from '@/components/ui';
import { InviteMemberModal } from '@/components/teams';
import {
  hasPermission,
  useCurrentMemberQuery,
  useInvitesQuery,
  useMembersQuery,
  useRevokeInviteMutation,
  useRolesQuery,
} from '@/hooks';
import { formatShortDate, formatUserName } from '@/utils';

export function MembersPage() {
  const [search, setSearch] = useState('');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const { data: currentMember } = useCurrentMemberQuery();
  const { data: membersData, isLoading } = useMembersQuery(search);
  const { data: roles = [] } = useRolesQuery();
  const canReadMembers = hasPermission(currentMember?.permissions, PERMISSIONS.MEMBERS_READ);
  const canInvite = hasPermission(currentMember?.permissions, PERMISSIONS.MEMBERS_INVITE);
  const canManage = hasPermission(currentMember?.permissions, PERMISSIONS.MEMBERS_MANAGE);
  const { data: invites = [] } = useInvitesQuery(canReadMembers);
  const revokeInvite = useRevokeInviteMutation();

  const members = membersData?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Members & Invitations</h2>
          <p className="text-sm text-text-secondary">
            View workspace members, inspect roles, and invite new teammates.
          </p>
        </div>

        {canInvite && (
          <Button
            onClick={() => {
              setInviteModalOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Invite Member
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Active Members ({membersData?.meta.total ?? 0})</CardTitle>
              <CardDescription>
                Click a member to view profile, teams, and role assignment.
              </CardDescription>
            </div>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-text-muted" />
              <Input
                aria-label="Search members"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                placeholder="Search by name or email..."
                className="pl-8"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : members.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">No matching members found.</p>
          ) : (
            <ul className="divide-y divide-border">
              {members.map((member) => {
                const displayName = formatUserName(member.user);
                return (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <Link
                      to={`/members/${member.id}`}
                      className="flex min-w-0 items-center gap-3 hover:opacity-85"
                    >
                      <Avatar name={displayName} src={member.user.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-text-muted">{member.user.email}</p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-2">
                      <Badge variant="info">{member.role.name}</Badge>
                      <Badge variant="default">{member.teams.length} teams</Badge>
                      <Link to={`/members/${member.id}`}>
                        <Button variant="secondary" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations ({invites.length})</CardTitle>
            <CardDescription>
              Invited users automatically join this workspace on first Clerk sign-in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {invites.map((invite) => (
                <li key={invite.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-text-primary">{invite.email}</p>
                    <p className="text-xs text-text-muted">
                      Role: {invite.roleName} • Expires {formatShortDate(invite.expiresAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">{invite.status}</Badge>
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Revoke invite for ${invite.email}`}
                        onClick={() => {
                          void revokeInvite.mutateAsync(invite.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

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
