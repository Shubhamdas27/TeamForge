import { inviteMemberSchema, type RoleWithCountDto } from '@/shared';
import { type SyntheticEvent, useEffect, useState } from 'react';
import { useInviteMemberMutation } from '@/hooks';
import { Button, Input, Modal, Select } from '@/components/ui';

export interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
  roles: readonly RoleWithCountDto[];
}

export function InviteMemberModal({ open, onClose, roles }: InviteMemberModalProps) {
  const inviteMember = useInviteMemberMutation();
  const defaultRoleId = roles.find((r) => r.name === 'member')?.id ?? roles[0]?.id ?? '';

  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState(defaultRoleId);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setEmail('');
      setRoleId(roles.find((r) => r.name === 'member')?.id ?? roles[0]?.id ?? '');
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [open, roles]);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = inviteMemberSchema.safeParse({ email, roleId });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? 'Invalid invitation inputs');
      return;
    }

    try {
      const result = await inviteMember.mutateAsync(parsed.data);
      setEmail('');
      if (result.kind === 'member') {
        setSuccessMessage('Existing user added directly to the workspace.');
      } else {
        setSuccessMessage(
          'Pending invite saved. They will automatically join this workspace on sign-in.',
        );
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to invite member');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Member"
      description="Invite someone by email and assign their initial workspace role."
    >
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <label htmlFor="invite-email" className="text-xs font-medium text-text-secondary">
            Email Address
          </label>
          <Input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
            placeholder="teammate@company.com"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="invite-role" className="text-xs font-medium text-text-secondary">
            Role
          </label>
          <Select
            id="invite-role"
            value={roleId}
            onChange={(e) => {
              setRoleId(e.target.value);
            }}
            required
          >
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </Select>
        </div>

        {errorMessage && (
          <p role="alert" className="text-xs text-danger">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p role="status" className="text-xs text-success">
            {successMessage}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={inviteMember.isPending || !roleId}>
            {inviteMember.isPending ? 'Sending...' : 'Send Invite'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
