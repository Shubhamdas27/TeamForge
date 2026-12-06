import { SignUp } from '@clerk/react';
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

export function SignUpPage() {
  const clerkReady = isClerkConfigured();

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
            <span className="font-heading text-xl font-bold tracking-tight">
              {APP_CONFIG.APP_NAME}
            </span>
          </Link>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-secondary">
            Create your TeamForge account
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">
            Get started with an isolated workspace for your organization
          </p>
        </div>

        <div className="flex justify-center">
          {clerkReady ? (
            <SignUp
              routing="path"
              path="/sign-up"
              signInUrl="/sign-in"
              forceRedirectUrl="/workspaces/new"
            />
          ) : (
            <Card className="w-full p-5">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Clerk Configuration Required</CardTitle>
                  <Badge variant="warning">Setup Pending</Badge>
                </div>
                <CardDescription>
                  Set <code className="font-mono text-secondary">VITE_CLERK_PUBLISHABLE_KEY</code>{' '}
                  in <code className="font-mono text-secondary">frontend/.env</code> to enable user
                  registration.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center text-xs text-on-surface-muted">
                <Link to="/sign-in" className="font-medium text-primary hover:underline">
                  Back to sign-in
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </FadeContent>
    </div>
  );
}
