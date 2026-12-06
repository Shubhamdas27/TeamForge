import { ArrowLeft, FileCheck2, Shield } from 'lucide-react';
import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_CONFIG } from '@/constants';
import { FadeContent, LenisProvider } from '@/components/motion';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { SiteFooter } from './site-footer';
import { SiteNavbar } from './site-navbar';

function LegalPageShell({
  title,
  updatedDate,
  icon,
  children,
}: {
  title: string;
  updatedDate: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <LenisProvider>
      <div className="flex min-h-screen flex-col bg-neutral text-secondary">
        <SiteNavbar />

        <main className="cw-frame w-full flex-1 px-4 py-10 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <div className="mb-4">
              <Link to="/">
                <Button variant="secondary" size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back Home
                </Button>
              </Link>
            </div>
            <FadeContent trigger="mount" duration={0.35}>
              <Card className="p-5">
                <CardHeader>
                  <div className="flex items-center gap-2 text-primary">
                    {icon}
                    <span className="text-xs font-semibold">Legal</span>
                  </div>
                  <CardTitle className="font-heading text-[36px] font-bold leading-[43px] tracking-[-1.12px]">
                    {title}
                  </CardTitle>
                  <p className="text-xs text-on-surface-muted">Effective Date: {updatedDate}</p>
                </CardHeader>
                <CardContent className="space-y-5 text-sm leading-relaxed text-on-surface-muted">
                  {children}
                </CardContent>
              </Card>
            </FadeContent>
          </div>
        </main>

        <SiteFooter />
      </div>
    </LenisProvider>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      updatedDate="December 5, 2026"
      icon={<Shield className="h-4 w-4" />}
    >
      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">1. Information We Process</h2>
        <p>
          {APP_CONFIG.APP_NAME} processes account identity profiles via Clerk, workspace
          collaboration content (chat messages, HR records, CRM leads, and Knowledge Base pages),
          and optional integration tokens (Google Calendar OAuth2 and Web Push subscription
          endpoints) strictly to deliver requested workspace functionality.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">
          2. Multi-Tenant Isolation &amp; Storage
        </h2>
        <p>
          Every workspace record is logically isolated by workspace ID in PostgreSQL and encrypted
          in transit over HTTPS/TLS. File attachments use pre-signed S3 storage URLs, and passwords
          are never stored directly by {APP_CONFIG.APP_NAME}.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">
          3. Subprocessors &amp; Billing
        </h2>
        <p>
          Payment methods and tax invoices are handled directly by Stripe; we store only plan tier,
          subscription status, and invoice summary links. Transactional emails are delivered via
          Resend based on user notification preferences.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">4. Retention &amp; Contact</h2>
        <p>
          Free plan workspaces retain up to 90 days of chat history; paid workspaces support full
          retention. Workspace administrators may delete workspaces or export CRM/HR records at any
          time. Questions can be sent to{' '}
          <a href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`} className="text-accent hover:underline">
            {APP_CONFIG.SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}

export function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      updatedDate="December 5, 2026"
      icon={<FileCheck2 className="h-4 w-4" />}
    >
      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">1. Workspace Accounts</h2>
        <p>
          By creating a workspace on {APP_CONFIG.APP_NAME}, you represent that you have authority to
          bind your organization and agree to safeguard member access, custom role assignments, and
          connected third-party integrations.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">
          2. Subscriptions, Quotas &amp; Cancellations
        </h2>
        <p>
          Paid plans (`Pro` and `Enterprise`) are billed flat monthly per workspace via Stripe and
          renew automatically unless canceled before the billing period ends through the Stripe
          Customer Portal. Free workspaces remain subject to published member, channel, lead, and
          wiki page limits.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">3. Acceptable Use</h2>
        <p>
          Workspaces may not abuse API rate limits, upload malicious executables, or attempt
          unauthorized cross-tenant access. We reserve the right to suspend accounts violating
          platform security or rate policies.
        </p>
      </section>

      <section className="space-y-1.5">
        <h2 className="text-base font-semibold text-text-primary">4. Service Availability</h2>
        <p>
          Service health and incident alerts are monitored continuously. For support inquiries or
          legal notices, contact{' '}
          <a href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`} className="text-accent hover:underline">
            {APP_CONFIG.SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
