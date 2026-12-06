import { PERMISSIONS, updateTeamSchema } from '@/shared';
import { ArrowLeft, FolderPlus, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { type SyntheticEvent, useEffect, useState } from 'react';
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
  Input,
  Select,
  Skeleton,
} from '@/components/ui';
import { TeamFormModal } from '@/components/teams';
import {
  hasPermission,
  useAddTeamMemberMutation,
  useCurrentMemberQuery,
  useDeleteTeamMutation,
  useMembersQuery,
  useRemoveTeamMemberMutation,
  useTeamDetailQuery,
  useTeamsQuery,
  useUpdateTeamMutation,
} from '@/hooks';
import { formatUserName } from '@/utils';

export function TeamDetailPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();

  const { data: currentMember } = useCurrentMemberQuery();
  const { data: team, isLoading, isError } = useTeamDetailQuery(teamId);
  const { data: allTeams = [] } = useTeamsQuery();
  const { data: membersData } = useMembersQuery('', 1, 100);

  const updateTeam = useUpdateTeamMutation(teamId ?? '');
  const deleteTeam = useDeleteTeamMutation();
  const addTeamMember = useAddTeamMemberMutation(teamId ?? '');
  const removeTeamMember = useRemoveTeamMemberMutation(teamId ?? '');

  const canManageTeams = hasPermission(currentMember?.permissions, PERMISSIONS.TEAMS_MANAGE);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentTeamId, setParentTeamId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [subTeamModalOpen, setSubTeamModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (team) {
      setName(team.name);
      setDescription(team.description ?? '');
      setParentTeamId(team.parentTeamId ?? '');
      setFeedback(null);
      setErrorMessage(null);
    }
  }, [team]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !team) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p className="text-sm text-danger">Team could not be loaded.</p>
          <Link to="/teams">
            <Button variant="secondary" size="sm">
              Back to Teams
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const assignedMemberIds = new Set(team.members.map((item) => item.memberId));
  const availableMembers = (membersData?.items ?? []).filter((m) => !assignedMemberIds.has(m.id));
  const parentOptions = allTeams.filter((t) => t.id !== team.id);

  const handleSaveSettings = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFeedback(null);
    setErrorMessage(null);

    const parsed = updateTeamSchema.safeParse({
      name,
      description: description.trim() || null,
      parentTeamId: parentTeamId || null,
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Invalid team settings');
      return;
    }

    try {
      await updateTeam.mutateAsync(parsed.data);
      setFeedback('Team details updated.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update team');
    }
  };

  const handleDeleteTeam = async (): Promise<void> => {
    setErrorMessage(null);
    try {
      await deleteTeam.mutateAsync(team.id);
      void navigate('/teams');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to delete team');
    }
  };

  const handleAddMember = async (): Promise<void> => {
    if (!selectedMemberId) {
      return;
    }
    setErrorMessage(null);
    try {
      await addTeamMember.mutateAsync(selectedMemberId);
      setSelectedMemberId('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to add member');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <Link to="/teams" className="inline-flex items-center gap-1 hover:text-text-primary">
              <ArrowLeft className="h-3.5 w-3.5" />
              Teams
            </Link>
            {team.parentTeam && (
              <>
                <span>/</span>
                <Link to={`/teams/${team.parentTeam.id}`} className="hover:text-text-primary">
                  {team.parentTeam.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-text-primary">{team.name}</span>
          </div>
          <h2 className="text-2xl font-bold text-text-primary">{team.name}</h2>
          {team.description && <p className="text-sm text-text-secondary">{team.description}</p>}
        </div>

        {canManageTeams && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setSubTeamModalOpen(true);
              }}
            >
              <FolderPlus className="h-4 w-4" />
              Add Sub-Team
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={deleteTeam.isPending}
              onClick={() => {
                void handleDeleteTeam();
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete Team
            </Button>
          </div>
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Team Members ({team.members.length})</CardTitle>
            <CardDescription>Members assigned directly to {team.name}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {canManageTeams && (
              <div className="flex gap-2">
                <Select
                  aria-label="Select member to add"
                  value={selectedMemberId}
                  onChange={(e) => {
                    setSelectedMemberId(e.target.value);
                  }}
                >
                  <option value="">Select workspace member...</option>
                  {availableMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {formatUserName(member.user)} ({member.role.name})
                    </option>
                  ))}
                </Select>
                <Button
                  size="md"
                  disabled={!selectedMemberId || addTeamMember.isPending}
                  onClick={() => {
                    void handleAddMember();
                  }}
                >
                  <UserPlus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            )}

            {team.members.length === 0 ? (
              <p className="text-xs text-text-muted">No members assigned to this team yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {team.members.map((entry) => {
                  const user = entry.member.user;
                  const displayName = user ? formatUserName(user) : entry.memberId;
                  return (
                    <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                      <Link
                        to={`/members/${entry.memberId}`}
                        className="flex min-w-0 items-center gap-2.5 hover:opacity-80"
                      >
                        <Avatar name={displayName} src={user?.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-text-primary">
                            {displayName}
                          </p>
                          <p className="truncate text-xs text-text-muted">{user?.email}</p>
                        </div>
                      </Link>

                      <div className="flex items-center gap-2">
                        <Badge variant="default">{entry.member.role?.name ?? 'member'}</Badge>
                        {canManageTeams && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${displayName}`}
                            onClick={() => {
                              void removeTeamMember.mutateAsync(entry.memberId);
                            }}
                          >
                            <UserMinus className="h-4 w-4 text-danger" />
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sub-Teams ({team.subTeams.length})</CardTitle>
              <CardDescription>Nested teams reporting under {team.name}</CardDescription>
            </CardHeader>
            <CardContent>
              {team.subTeams.length === 0 ? (
                <p className="text-xs text-text-muted">No child sub-teams.</p>
              ) : (
                <div className="space-y-2">
                  {team.subTeams.map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/teams/${sub.id}`}
                      className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2 text-sm hover:border-accent"
                    >
                      <span className="font-medium text-text-primary">{sub.name}</span>
                      <Badge variant="default">{sub.memberCount} members</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Team Settings</CardTitle>
              <CardDescription>Rename team or change its position in the hierarchy</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  void handleSaveSettings(e);
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <label htmlFor="edit-team-name" className="text-xs text-text-secondary">
                    Team Name
                  </label>
                  <Input
                    id="edit-team-name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                    }}
                    disabled={!canManageTeams}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-team-parent" className="text-xs text-text-secondary">
                    Parent Team
                  </label>
                  <Select
                    id="edit-team-parent"
                    value={parentTeamId}
                    onChange={(e) => {
                      setParentTeamId(e.target.value);
                    }}
                    disabled={!canManageTeams}
                  >
                    <option value="">Top-level team (No parent)</option>
                    {parentOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-team-desc" className="text-xs text-text-secondary">
                    Description
                  </label>
                  <Input
                    id="edit-team-desc"
                    value={description}
                    onChange={(e) => {
                      setDescription(e.target.value);
                    }}
                    disabled={!canManageTeams}
                  />
                </div>

                {canManageTeams && (
                  <Button type="submit" disabled={updateTeam.isPending}>
                    {updateTeam.isPending ? 'Saving...' : 'Save Settings'}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <TeamFormModal
        open={subTeamModalOpen}
        onClose={() => {
          setSubTeamModalOpen(false);
        }}
        teams={allTeams}
        defaultParentTeamId={team.id}
      />
    </div>
  );
}
