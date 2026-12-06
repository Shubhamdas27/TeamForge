import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChannels } from '../../hooks/use-chat';
import { useChatSocket } from '../../hooks/use-chat-socket';
import { useChatStore } from '../../stores/chat-store';
import { SearchMessagesModal } from './search-messages-modal';

export function ChatRealtimeBridge() {
  useChatSocket();

  const navigate = useNavigate();
  const activeChannelId = useChatStore((state) => state.activeChannelId);
  const searchModalOpen = useChatStore((state) => state.searchModalOpen);
  const setSearchModalOpen = useChatStore((state) => state.setSearchModalOpen);
  const setActiveChannelId = useChatStore((state) => state.setActiveChannelId);

  const { data: channels = [] } = useChannels();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [setSearchModalOpen]);

  return (
    <SearchMessagesModal
      open={searchModalOpen}
      onClose={() => {
        setSearchModalOpen(false);
      }}
      channels={channels}
      activeChannelId={activeChannelId}
      onSelectResult={(message) => {
        setActiveChannelId(message.channelId);
        void navigate(`/chat/${message.channelId}`);
      }}
    />
  );
}
