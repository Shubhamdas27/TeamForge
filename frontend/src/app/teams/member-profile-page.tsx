import { PERMISSIONS } from '@/shared';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  Skeleton,
} from '@/components/ui';
import {
  hasPermission,
  useCurrentMemberQuery,
  useMemberDetailQuery,
  useRemoveMemberMutation,
  useRolesQuery,
  useUpdateMemberRoleMutation,
} from '@/hooks';
import { formatShortDate, formatUserName } from '@/utils';

export function MemberProfilePage() {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();

  const { data: currentMember } = useCurrentMemberQuery();
  const { data: member, isLoading, isError } = useMemberDetailQuery(memberId);
  const { data: roles = [] } = useRolesQuery();

  const updateRole = useUpdateMemberRoleMutation();
  const removeMember = useRemoveMemberMutation();

  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setSelectedRoleId(member.roleId);
    }
  }, [member]);

  if (isLoading) {
    return <Skeleton className="h-48 w-full" />;
  }

  if (isError || !member) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p className="text-sm text-danger">Member profile not found.</p>
          <Link to="/members">
            <Button variant="secondary" size="sm">
              Back to Directory
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const displayName = formatUserName(member.user);
  const canManage = hasPermission(currentMember?.permissions, PERMISSIONS.MEMBERS_MANAGE);
  const isSelf = currentMember?.member.id === member.id;

  const handleSaveRole = async (): Promise<void> => {
    setErrorMessage(null);
    setFeedback(null);
    try {
      await updateRole.mutateAsync({ memberId: member.id, roleId: selectedRoleId });
      setFeedback('Member role updated.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update role');
    }
  };

  const handleRemove = async (): Promise<void> => {
    setErrorMessage(null);
    try {
      await removeMember.mutateAsync(member.id);
      void navigate('/members');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to remove member');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/members"
            className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Members Directory
          </Link>
          <div className="flex items-center gap-3 pt-1">
            <Avatar name={displayName} src={member.user.avatarUrl} size="md" />
            <div>
              <h2 className="text-2xl font-bold text-text-primary">{displayName}</h2>
              <p className="text-sm text-text-secondary">{member.user.email}</p>
            </div>
          </div>
        </div>

        {canManage && !isSelf && (
          <Button
            variant="danger"
            disabled={removeMember.isPending}
            onClick={() => {
              void handleRemove();
            }}
          >
            <Trash2 className="h-4 w-4" />
            Remove Member
          </Button>
        )}
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-md border border-danger/40 bg-danger/10 p-3 text-xs text-danger"
        >
          {errorMessage}
        </p>
      )}
      {feedback && (
        <p
          role="status"
          className="rounded-md border border-success/40 bg-success/10 p-3 text-xs text-success"
        >
          {feedback}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Role & Membership</CardTitle>
            <CardDescription>Joined {formatShortDate(member.joinedAt)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-secondary">Current Role</span>
              <Badge variant="info">{member.role.name}</Badge>
            </div>

            {canManage && (
              <div className="space-y-2 border-t border-border pt-3">
                <label
                  htmlFor="member-role-select"
                  className="text-xs font-medium text-text-secondary"
                >
                  Assign Workspace Role
                </label>
                <div className="flex gap-2">
                  <Select
                    id="member-role-select"
                    value={selectedRoleId}
                    onChange={(e) => {
                      setSelectedRoleId(e.target.value);
                    }}
                  >
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </Select>
                  <Button
                    disabled={
                      !selectedRoleId || selectedRoleId === member.roleId || updateRole.isPending
                    }
                    onClick={() => {
                      void handleSaveRole();
                    }}
                  >
                    {updateRole.isPending ? 'Saving...' : 'Update'}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teams ({member.teams.length})</CardTitle>
            <CardDescription>Teams this member belongs to</CardDescription>
          </CardHeader>
          <CardContent>
            {member.teams.length === 0 ? (
              <p className="text-xs text-text-muted">Not assigned to any teams yet.</p>
            ) : (
              <div className="space-y-2">
                {member.teams.map((team) => (
                  <Link
                    key={team.id}
                    to={`/teams/${team.id}`}
                    className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2 text-sm hover:border-accent"
                  >
                    <span className="font-medium text-text-primary">{team.name}</span>
                    <span className="text-xs text-text-muted">Open team</span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
