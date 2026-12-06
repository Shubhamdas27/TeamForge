import { ClerkProvider } from '@clerk/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Mesurer } from 'mesurer';
import { AppRouter } from '@/app/router';
import { ErrorBoundary } from '@/components/ui';
import { APP_CONFIG, isClerkConfigured } from '@/constants';
import { queryClient } from '@/lib';

const isDevelopmentOverlayEnabled = import.meta.env.MODE === 'development';

export function App() {
  const content = (
    <ErrorBoundary fallbackTitle="TeamForge encountered an unexpected error">
      <QueryClientProvider client={queryClient}>
        <AppRouter />
      </QueryClientProvider>
    </ErrorBoundary>
  );

  if (isClerkConfigured()) {
    return (
      <ClerkProvider publishableKey={APP_CONFIG.CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/sign-in">
        <>
          {content}
          {isDevelopmentOverlayEnabled && <Mesurer />}
        </>
      </ClerkProvider>
    );
  }

  return (
    <>
      {content}
      {isDevelopmentOverlayEnabled && <Mesurer />}
    </>
  );
}
