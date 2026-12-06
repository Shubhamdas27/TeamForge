import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { AppShell } from '@/components/layout';
import { useThemeSync } from '@/hooks';
import { ProtectedRoute } from './auth/protected-route';

const LandingPage = lazy(() =>
  import('./marketing/landing-page').then((m) => ({ default: m.LandingPage })),
);
const PrivacyPolicyPage = lazy(() =>
  import('./marketing/legal-pages').then((m) => ({ default: m.PrivacyPolicyPage })),
);
const TermsOfServicePage = lazy(() =>
  import('./marketing/legal-pages').then((m) => ({ default: m.TermsOfServicePage })),
);
const SignInPage = lazy(() =>
  import('./auth/sign-in-page').then((m) => ({ default: m.SignInPage })),
);
const SignUpPage = lazy(() =>
  import('./auth/sign-up-page').then((m) => ({ default: m.SignUpPage })),
);
const DashboardPage = lazy(() =>
  import('./dashboard/dashboard-page').then((m) => ({ default: m.DashboardPage })),
);
const CreateWorkspacePage = lazy(() =>
  import('./workspaces/create-workspace-page').then((m) => ({ default: m.CreateWorkspacePage })),
);
const TeamsPage = lazy(() => import('./teams/teams-page').then((m) => ({ default: m.TeamsPage })));
const TeamDetailPage = lazy(() =>
  import('./teams/team-detail-page').then((m) => ({ default: m.TeamDetailPage })),
);
const MembersPage = lazy(() =>
  import('./teams/members-page').then((m) => ({ default: m.MembersPage })),
);
const MemberProfilePage = lazy(() =>
  import('./teams/member-profile-page').then((m) => ({ default: m.MemberProfilePage })),
);
const SettingsPage = lazy(() =>
  import('./settings/settings-page').then((m) => ({ default: m.SettingsPage })),
);
const PricingPage = lazy(() =>
  import('./billing/pricing-page').then((m) => ({ default: m.PricingPage })),
);
const ChatPage = lazy(() => import('./chat/chat-page').then((m) => ({ default: m.ChatPage })));
const HrPage = lazy(() => import('./hr/hr-page').then((m) => ({ default: m.HrPage })));
const LeadsPage = lazy(() => import('./leads/leads-page').then((m) => ({ default: m.LeadsPage })));
const KbPage = lazy(() => import('./kb/kb-page').then((m) => ({ default: m.KbPage })));

function ThemeRouteSync() {
  const { pathname } = useLocation();
  useThemeSync(pathname);
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ThemeRouteSync />
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center bg-bg-primary p-6">
            <Skeleton className="h-10 w-48" />
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="workspaces/new" element={<CreateWorkspacePage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="teams/:teamId" element={<TeamDetailPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="members/:memberId" element={<MemberProfilePage />} />
            <Route path="settings" element={<SettingsPage initialTab="roles" />} />
            <Route path="settings/roles" element={<SettingsPage initialTab="roles" />} />
            <Route
              path="settings/notifications"
              element={<SettingsPage initialTab="notifications" />}
            />
            <Route path="settings/billing" element={<SettingsPage initialTab="billing" />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="chat/:channelId" element={<ChatPage />} />
            <Route path="hr" element={<HrPage initialTab="leave" />} />
            <Route path="hr/approvals" element={<HrPage initialTab="approvals" />} />
            <Route path="hr/holidays" element={<HrPage initialTab="holidays" />} />
            <Route path="hr/attendance" element={<HrPage initialTab="attendance" />} />
            <Route path="hr/payroll" element={<HrPage initialTab="payroll" />} />
            <Route path="hr/reviews" element={<HrPage initialTab="reviews" />} />
            <Route path="hr/onboarding" element={<HrPage initialTab="onboarding" />} />
            <Route path="hr/policies" element={<HrPage initialTab="policies" />} />
            <Route path="leads" element={<LeadsPage initialTab="kanban" />} />
            <Route path="leads/list" element={<LeadsPage initialTab="list" />} />
            <Route path="leads/analytics" element={<LeadsPage initialTab="analytics" />} />
            <Route path="leads/settings" element={<LeadsPage initialTab="settings" />} />
            <Route path="kb" element={<KbPage />} />
            <Route path="kb/:pageId" element={<KbPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
