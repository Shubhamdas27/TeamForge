import { Lock, ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { TeamForgeMark } from '@/components/ui';
import { APP_CONFIG } from '@/constants';
import { type ShowcaseTabId, scrollToElementSafely } from './showcase-tabs';

export interface SiteFooterProps {
  onSelectModule?: (tabId: ShowcaseTabId) => void;
}

const PRODUCT_LINKS: ReadonlyArray<{ id: ShowcaseTabId; label: string }> = [
  { id: 'dashboard', label: 'Executive Dashboard' },
  { id: 'chat', label: 'Team Chat' },
  { id: 'hr', label: 'HR Portal' },
  { id: 'leads', label: 'CRM Pipeline' },
  { id: 'kb', label: 'Knowledge Base' },
];

export function SiteFooter({ onSelectModule }: SiteFooterProps) {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const handleModuleJump = (tabId: ShowcaseTabId) => {
    if (onSelectModule) {
      onSelectModule(tabId);
      scrollToElementSafely('previews');
    }
  };

  const anchorHref = (id: string) => (isLanding ? `#${id}` : `/#${id}`);

  return (
    <footer className="bg-neutral text-secondary">
      <div className="cw-frame px-4 pt-12 pb-20 sm:px-6 sm:pt-14 sm:pb-24">
        <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="w-full bg-secondary px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
              PRODUCTS
            </p>
            <ul className="mt-3.5 space-y-2.5 text-[13px] font-medium text-[#4B5563]">
              {PRODUCT_LINKS.map((mod) => (
                <li key={mod.id}>
                  {isLanding && onSelectModule ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleModuleJump(mod.id);
                      }}
                      className="text-left transition-colors hover:text-secondary"
                    >
                      {mod.label}
                    </button>
                  ) : (
                    <Link to="/#previews" className="transition-colors hover:text-secondary">
                      {mod.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="w-full bg-secondary px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
              RESOURCES
            </p>
            <ul className="mt-3.5 space-y-2.5 text-[13px] font-medium text-[#4B5563]">
              <li>
                <a href={anchorHref('x-factors')} className="transition-colors hover:text-secondary">
                  X-Factors Architecture
                </a>
              </li>
              <li>
                <a
                  href="/diagrams/teamforge-architecture.html?theme=light"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-secondary"
                >
                  Architecture Flowchart
                </a>
              </li>
              <li>
                <a href={anchorHref('how-to-use')} className="transition-colors hover:text-secondary">
                  How to Use
                </a>
              </li>
              <li>
                <a href={anchorHref('by-team')} className="transition-colors hover:text-secondary">
                  Department Playbooks
                </a>
              </li>
              <li>
                <a
                  href={anchorHref('kb-governance')}
                  className="transition-colors hover:text-secondary"
                >
                  KB Governance
                </a>
              </li>
              <li>
                <a href={anchorHref('pricing')} className="transition-colors hover:text-secondary">
                  Workspace Pricing
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="w-full bg-secondary px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
              LEGAL
            </p>
            <ul className="mt-3.5 space-y-2.5 text-[13px] font-medium text-[#4B5563]">
              <li>
                <Link to="/privacy" className="transition-colors hover:text-secondary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition-colors hover:text-secondary">
                  Terms of Service
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`}
                  className="transition-colors hover:text-secondary"
                >
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <p className="w-full bg-secondary px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white">
                DEVELOPER
              </p>
              <ul className="mt-3.5 space-y-2.5 text-[13px] font-medium text-[#4B5563]">
                <li>
                  <Link to="/sign-up" className="transition-colors hover:text-secondary">
                    Start Free Workspace
                  </Link>
                </li>
                <li>
                  <Link to="/sign-in" className="transition-colors hover:text-secondary">
                    Workspace Sign In
                  </Link>
                </li>
                <li>
                  <a href={anchorHref('features')} className="transition-colors hover:text-secondary">
                    Integrated Suites
                  </a>
                </li>
              </ul>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-[#E5E7EB] pt-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5">
                <ShieldCheck className="h-4 w-4 text-secondary" />
                <div className="leading-none">
                  <p className="font-mono text-[10px] font-bold tracking-[0.04em] text-secondary">
                    workspace_id
                  </p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.08em] text-[#6B7280]">
                    ISOLATED
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5">
                <Lock className="h-4 w-4 text-secondary" />
                <div className="leading-none">
                  <p className="font-mono text-[10px] font-bold tracking-[0.04em] text-secondary">
                    26+ RBAC
                  </p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.08em] text-[#6B7280]">
                    MATRIX
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-y border-[#E5E7EB] py-4">
          <div className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 bg-[#10B981]" aria-hidden="true" />
            <span className="text-[12px] font-medium text-[#059669]">All systems normal</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12px] font-medium text-[#4B5563]">
            <a href={anchorHref('previews')} className="transition-colors hover:text-secondary">
              Previews
            </a>
            <a href={anchorHref('x-factors')} className="transition-colors hover:text-secondary">
              Architecture
            </a>
            <a href={anchorHref('pricing')} className="transition-colors hover:text-secondary">
              Pricing
            </a>
            <a
              href={`mailto:${APP_CONFIG.SUPPORT_EMAIL}`}
              className="transition-colors hover:text-secondary"
            >
              Support
            </a>
          </div>
        </div>

        <div className="overflow-x-clip pt-6 pb-6 sm:pt-8 sm:pb-8">
          <div
            aria-label="TeamForge"
            className="w-full select-none whitespace-nowrap text-center font-heading text-[clamp(3.1rem,16.5vw,14.2rem)] font-bold lowercase leading-[1.0] tracking-[-0.045em] text-secondary"
          >
            teamforge
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 text-[11.5px] text-[#6B7280]">
          <p className="inline-flex items-center gap-2">
            <TeamForgeMark variant="color" size="xs" decorative />
            <span>One unified workspace built on {APP_CONFIG.APP_NAME}</span>
          </p>
          <p>
            &copy; {new Date().getFullYear()} {APP_CONFIG.APP_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
}
