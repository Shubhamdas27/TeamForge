import { SignIn } from '@clerk/react';
import { Link } from 'react-router-dom';
import { DotGrid, FadeContent } from '@/components/motion';
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  TeamForgeMark,
} from '@/components/ui';
import { APP_CONFIG, isClerkConfigured } from '@/constants';
import { useHealthQuery } from '@/hooks';

export function SignInPage() {
  const clerkReady = isClerkConfigured();
  const { data: health, isError } = useHealthQuery();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-neutral p-6 text-secondary">
      <div className="pointer-events-none absolute inset-0 opacity-60">
        <DotGrid
          dotSize={4}
          gap={26}
          baseColor="#E5E7EB"
          activeColor="#1875EE"
          proximity={140}
          opacity={0.6}
          glow={0.2}
        />
      </div>

      <FadeContent trigger="mount" duration={0.35} className="relative z-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="mb-3 inline-flex items-center gap-2.5 font-medium text-secondary">
            <TeamForgeMark variant="badge" size="lg" decorative />
            <h1 className="font-heading text-xl font-bold tracking-tight">
              {APP_CONFIG.APP_NAME}
            </h1>
          </Link>
          <p className="text-sm text-on-surface-muted">
            Multi-tenant workspace for chat, HR, leads, and knowledge base
          </p>
        </div>

        <div className="flex justify-center">
          {clerkReady ? (
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              forceRedirectUrl="/dashboard"
            />
          ) : (
            <Card className="w-full p-5">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Clerk Configuration Required</CardTitle>
                  <Badge variant="warning">Setup Pending</Badge>
                </div>
                <CardDescription>
                  Authentication is enforced by Clerk. Add your Clerk publishable key to enable
                  sign-in.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-md border border-border bg-neutral-50 p-3 font-mono text-xs text-on-surface-muted">
                  <p>VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</p>
                  <p>CLERK_SECRET_KEY=sk_test_...</p>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                  <span className="text-on-surface-muted">API Health Status</span>
                  {isError ? (
                    <Badge variant="danger">API Offline</Badge>
                  ) : health ? (
                    <Badge variant={health.status === 'ok' ? 'success' : 'warning'}>
                      API {health.status} (DB: {health.services.database})
                    </Badge>
                  ) : (
                    <Badge variant="default">Checking...</Badge>
                  )}
                </div>

                <div className="text-center text-xs text-on-surface-muted">
                  Need an account setup view?{' '}
                  <Link to="/sign-up" className="font-medium text-primary hover:underline">
                    View sign-up setup
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </FadeContent>
    </div>
  );
}
