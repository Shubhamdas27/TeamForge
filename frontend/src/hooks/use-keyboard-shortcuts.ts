import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUiStore } from '@/stores';

const ROUTE_SHORTCUTS: Record<string, string> = {
  '1': '/dashboard',
  '2': '/chat',
  '3': '/teams',
  '4': '/hr',
  '5': '/leads',
  '6': '/kb',
  '7': '/settings',
  '8': '/pricing',
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true;
  }
  return target.isContentEditable;
}

export function useKeyboardShortcuts(): void {
  const navigate = useNavigate();
  const setShortcutsModalOpen = useUiStore((state) => state.setShortcutsModalOpen);
  const shortcutsModalOpen = useUiStore((state) => state.shortcutsModalOpen);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key === '/') {
        event.preventDefault();
        setShortcutsModalOpen(!shortcutsModalOpen);
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      if (event.altKey && !event.ctrlKey && !event.metaKey) {
        const route = ROUTE_SHORTCUTS[event.key];
        if (route) {
          event.preventDefault();
          void navigate(route);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [navigate, setShortcutsModalOpen, shortcutsModalOpen]);
}
