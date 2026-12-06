import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PERMISSIONS } from '../../shared';
import { useChannels } from '../../hooks/use-chat';
import { useCurrentMemberQuery } from '../../hooks/use-members';
import { hasPermission } from '../../hooks/use-workspace-api';
import { useChatStore } from '../../stores/chat-store';
import { useWorkspaceStore } from '../../stores/workspace-store';
import { Skeleton } from '@/components/ui';
import { ChannelListSidebar } from './channel-list-sidebar';
import { CreateChannelModal } from './create-channel-modal';
import { CreateDmModal } from './create-dm-modal';

export function SidebarChatSection() {
  const navigate = useNavigate();
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [createDmOpen, setCreateDmOpen] = useState(false);

  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const { data: currentMember } = useCurrentMemberQuery();
  const activeChannelId = useChatStore((state) => state.activeChannelId);
  const unreadByChannel = useChatStore((state) => state.unreadByChannel);
  const onlineByWorkspace = useChatStore((state) => state.onlineMemberIdsByWorkspace);
  const setActiveChannelId = useChatStore((state) => state.setActiveChannelId);

  const { data: channels = [], isLoading } = useChannels();
  const onlineMemberIds = activeWorkspaceId ? (onlineByWorkspace[activeWorkspaceId] ?? []) : [];
  const canWrite = hasPermission(currentMember?.permissions, PERMISSIONS.CHAT_WRITE);

  if (isLoading && channels.length === 0) {
    return (
      <div className="space-y-2 px-2 py-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-7 w-full" />
        <Skeleton className="h-7 w-full" />
      </div>
    );
  }

  return (
    <>
      <ChannelListSidebar
        channels={channels}
        activeChannelId={activeChannelId}
        unreadByChannel={unreadByChannel}
        onlineMemberIds={onlineMemberIds}
        currentMemberId={currentMember?.member.id ?? null}
        canWrite={canWrite}
        onSelectChannel={(channel) => {
          setActiveChannelId(channel.id);
          void navigate(`/chat/${channel.id}`);
        }}
        onOpenCreateChannel={() => {
          setCreateChannelOpen(true);
        }}
        onOpenCreateDm={() => {
          setCreateDmOpen(true);
        }}
      />

      <CreateChannelModal
        open={createChannelOpen}
        onClose={() => {
          setCreateChannelOpen(false);
        }}
        onCreated={(channel) => {
          setActiveChannelId(channel.id);
          void navigate(`/chat/${channel.id}`);
        }}
      />

      <CreateDmModal
        open={createDmOpen}
        onClose={() => {
          setCreateDmOpen(false);
        }}
        onCreated={(dm) => {
          setActiveChannelId(dm.id);
          void navigate(`/chat/${dm.id}`);
        }}
      />
    </>
  );
}
