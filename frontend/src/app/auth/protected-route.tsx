import { useAuth } from '@clerk/react';
import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { isClerkConfigured } from '@/constants';

export interface ProtectedRouteProps {
  children: ReactNode;
}

function ClerkAuthGuard({ children }: ProtectedRouteProps) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-primary p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />;
  }

  return <>{children}</>;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  if (!isClerkConfigured()) {
    return <Navigate to="/sign-in" replace />;
  }

  return <ClerkAuthGuard>{children}</ClerkAuthGuard>;
}
