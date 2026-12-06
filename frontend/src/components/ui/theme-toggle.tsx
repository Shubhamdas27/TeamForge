import { Moon, Sun } from 'lucide-react';
import { resolveEffectiveTheme, useUiStore } from '@/stores';
import { Button } from './button';

export function ThemeToggle() {
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const effectiveTheme = resolveEffectiveTheme(theme);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleTheme}
      aria-label={`Switch to ${effectiveTheme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Theme: ${theme} (click to toggle dark/light)`}
    >
      {effectiveTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
