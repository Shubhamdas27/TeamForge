import { Keyboard } from 'lucide-react';
import { useUiStore } from '@/stores';
import { Badge } from './badge';
import { Button } from './button';
import { Modal } from './modal';

interface ShortcutEntry {
  keys: readonly string[];
  label: string;
}

const SHORTCUT_GROUPS: readonly { title: string; items: readonly ShortcutEntry[] }[] = [
  {
    title: 'Global Controls',
    items: [
      { keys: ['Cmd / Ctrl', 'K'], label: 'Open workspace command & chat search' },
      { keys: ['Cmd / Ctrl', '/'], label: 'Toggle keyboard shortcuts dialog' },
      { keys: ['Esc'], label: 'Close active dialog or drawer' },
    ],
  },
  {
    title: 'Quick Navigation',
    items: [
      { keys: ['Alt', '1'], label: 'Go to Dashboard overview' },
      { keys: ['Alt', '2'], label: 'Go to Team Chat' },
      { keys: ['Alt', '3'], label: 'Go to Teams & Directory' },
      { keys: ['Alt', '4'], label: 'Go to HR Portal' },
      { keys: ['Alt', '5'], label: 'Go to Leads Pipeline' },
      { keys: ['Alt', '6'], label: 'Go to Knowledge Base' },
      { keys: ['Alt', '7'], label: 'Go to Workspace Settings' },
      { keys: ['Alt', '8'], label: 'Go to Plans & Billing' },
    ],
  },
];

export function KeyboardShortcutsModal() {
  const open = useUiStore((state) => state.shortcutsModalOpen);
  const setOpen = useUiStore((state) => state.setShortcutsModalOpen);

  return (
    <Modal
      open={open}
      onClose={() => {
        setOpen(false);
      }}
      title="Keyboard Shortcuts"
      description="Navigate modules and trigger workspace actions quickly from your keyboard."
      size="md"
    >
      <div className="space-y-4">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.title} className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
              <Keyboard className="h-3.5 w-3.5" />
              <span>{group.title}</span>
            </h3>
            <ul className="divide-y divide-border rounded-md border border-border bg-bg-secondary">
              {group.items.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-4 px-3 py-2 text-xs"
                >
                  <span className="text-text-primary">{item.label}</span>
                  <span className="flex items-center gap-1">
                    {item.keys.map((key) => (
                      <Badge key={key} variant="default">
                        {key}
                      </Badge>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="flex justify-end pt-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setOpen(false);
            }}
          >
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
