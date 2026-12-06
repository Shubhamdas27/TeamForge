import { useAuth } from '@clerk/react';
import {
  ArrowRight,
  ChevronDown,
  Database,
  KeyRound,
  Layers,
  Menu,
  Rocket,
  ShieldCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, TeamForgeLogo } from '@/components/ui';
import { isClerkConfigured } from '@/constants';
import { cn } from '@/utils';
import { SHOWCASE_TABS, type ShowcaseTabId, scrollToElementSafely } from './showcase-tabs';

type MegaMenuKey = 'product' | 'solutions' | null;

const CAPABILITY_ITEMS = [
  { label: 'Tenant Isolation (workspace_id)', section: 'x-factors', icon: Database },
  { label: 'Custom RBAC (26+ permission keys)', section: 'x-factors', icon: KeyRound },
  { label: 'Socket.io + Redis Pub/Sub', section: 'features', icon: Zap },
  { label: '3-Step Onboarding Guide', section: 'how-to-use', icon: Rocket },
  { label: 'Knowledge Base & Version Diffs', section: 'kb-governance', icon: Layers },
] as const;

const INFRA_ITEMS = [
  { label: 'PostgreSQL + Prisma Schema', detail: 'Logical multi-tenant partitioning' },
  { label: 'Clerk Auth & JWT Verification', detail: 'Session-checked workspace APIs' },
  { label: 'Stripe Workspace Subscriptions', detail: 'Flat monthly quotas, zero seat tax' },
  { label: 'Google Calendar & Web Push', detail: 'OAuth2 leave sync & instant alerts' },
] as const;

const DEPARTMENT_SOLUTIONS = [
  { id: 'eng', title: 'Engineering & Product', desc: 'Channels, release threads & SOP runbooks' },
  { id: 'hr', title: 'People & HR Ops', desc: 'Leave balances, approval queues & holidays' },
  { id: 'sales', title: 'Sales & Revenue', desc: 'Kanban stages, scoring & pipeline velocity' },
  { id: 'exec', title: 'Leadership & Exec', desc: 'Role-scoped telemetry & Redis-cached KPIs' },
] as const;

function AuthenticatedWorkspaceAction() {
  const { isSignedIn } = useAuth();
  if (!isSignedIn) {
    return (
      <Link to="/sign-up">
        <Button size="sm" className="h-9 rounded-[6px] px-3.5 text-[13.5px] font-semibold">
          Start free
        </Button>
      </Link>
    );
  }
  return (
    <Link to="/dashboard">
      <Button size="sm" className="h-9 rounded-[6px] px-3.5 text-[13.5px] font-semibold">
        Open workspace
      </Button>
    </Link>
  );
}

export interface SiteNavbarProps {
  onSelectModule?: (tabId: ShowcaseTabId) => void;
}

export function SiteNavbar({ onSelectModule }: SiteNavbarProps) {
  const clerkReady = isClerkConfigured();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const [openMenu, setOpenMenu] = useState<MegaMenuKey>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setMobileMenuOpen(false);
      }
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        event.target instanceof Node &&
        !headerRef.current.contains(event.target)
      ) {
        setOpenMenu(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  const jumpToModule = (tabId: ShowcaseTabId) => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    if (onSelectModule) {
      onSelectModule(tabId);
      scrollToElementSafely('previews');
    }
  };

  const jumpToSection = (sectionId: string) => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    if (isLanding) {
      scrollToElementSafely(sectionId);
    }
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full border-b border-[#EDEDF0] bg-white/80 backdrop-blur-md"
    >
      <div className="cw-frame relative flex h-[60px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-5">
          <Link to="/" className="shrink-0">
            <TeamForgeLogo variant="badge" size="md" />
          </Link>

          <span aria-hidden="true" className="hidden h-5 w-px bg-[#EDEDF0] md:block" />

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              aria-expanded={openMenu === 'product'}
              aria-haspopup="menu"
              onClick={() => {
                setOpenMenu((prev) => (prev === 'product' ? null : 'product'));
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium transition-colors',
                openMenu === 'product'
                  ? 'bg-[#F2F3F5] text-secondary'
                  : 'text-[#60646C] hover:bg-[#F2F3F5] hover:text-secondary',
              )}
            >
              <span>Product</span>
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform duration-150', {
                  'rotate-180': openMenu === 'product',
                })}
              />
            </button>

            <button
              type="button"
              aria-expanded={openMenu === 'solutions'}
              aria-haspopup="menu"
              onClick={() => {
                setOpenMenu((prev) => (prev === 'solutions' ? null : 'solutions'));
              }}
              className={cn(
                'inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium transition-colors',
                openMenu === 'solutions'
                  ? 'bg-[#F2F3F5] text-secondary'
                  : 'text-[#60646C] hover:bg-[#F2F3F5] hover:text-secondary',
              )}
            >
              <span>Solutions</span>
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform duration-150', {
                  'rotate-180': openMenu === 'solutions',
                })}
              />
            </button>

            {isLanding ? (
              <>
                <a
                  href="#x-factors"
                  onClick={() => {
                    jumpToSection('x-factors');
                  }}
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  X-Factors
                </a>
                <a
                  href="#how-to-use"
                  onClick={() => {
                    jumpToSection('how-to-use');
                  }}
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  How to Use
                </a>
                <a
                  href="#pricing"
                  onClick={() => {
                    jumpToSection('pricing');
                  }}
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  Pricing
                </a>
              </>
            ) : (
              <>
                <Link
                  to="/#x-factors"
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  X-Factors
                </Link>
                <Link
                  to="/#how-to-use"
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  How to Use
                </Link>
                <Link
                  to="/#pricing"
                  className="rounded-[7px] px-2.5 py-1.5 text-[13.5px] font-medium text-[#60646C] transition-colors hover:bg-[#F2F3F5] hover:text-secondary"
                >
                  Pricing
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            to="/sign-in"
            className="hidden h-9 items-center px-2 text-[13.5px] font-medium text-[#60646C] transition-colors hover:text-secondary md:inline-flex"
          >
            Sign in
          </Link>

          {isLanding ? (
            <a
              href="#previews"
              className="cw-btn-secondary hidden h-9 items-center rounded-[6px] px-3.5 text-[13.5px] font-semibold transition-colors sm:inline-flex"
            >
              Live previews
            </a>
          ) : (
            <Link
              to="/#previews"
              className="cw-btn-secondary hidden h-9 items-center rounded-[6px] px-3.5 text-[13.5px] font-semibold transition-colors sm:inline-flex"
            >
              Live previews
            </Link>
          )}

          {clerkReady ? (
            <AuthenticatedWorkspaceAction />
          ) : (
            <Link to="/sign-up">
              <Button size="sm" className="h-9 rounded-[6px] px-3.5 text-[13.5px] font-semibold">
                Start free
              </Button>
            </Link>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#D9DBE0] bg-neutral text-secondary transition-colors hover:bg-[#F8FAFC] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {openMenu === 'product' ? (
          <div
            role="menu"
            aria-label="Workspace modules menu"
            className="absolute inset-x-0 top-full hidden border-x border-b border-[#EDEDF0] bg-neutral shadow-[0_24px_48px_-16px_rgba(28,32,36,0.14)] md:block"
          >
            <div className="grid grid-cols-3 divide-x divide-[#EDEDF0]">
              <div className="space-y-3 p-5">
                <p className="cw-eyebrow">INTEGRATED SUITES</p>
                <div className="space-y-1.5">
                  {SHOWCASE_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const inner = (
                      <div className="group flex items-start gap-2.5 rounded-[6px] p-1.5 text-left transition-colors hover:bg-[#F8FAFC]">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[#E5E7EB] bg-neutral text-primary">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-secondary group-hover:text-primary">
                            {tab.label}
                          </p>
                          <p className="line-clamp-1 text-xs text-[#60646C]">{tab.caption}</p>
                        </div>
                      </div>
                    );

                    return isLanding && onSelectModule ? (
                      <button
                        key={tab.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          jumpToModule(tab.id);
                        }}
                        className="block w-full text-left"
                      >
                        {inner}
                      </button>
                    ) : (
                      <Link
                        key={tab.id}
                        to="/#previews"
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                        }}
                        className="block"
                      >
                        {inner}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 p-5">
                <p className="cw-eyebrow">CAPABILITIES & X-FACTORS</p>
                <div className="space-y-1.5">
                  {CAPABILITY_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return isLanding ? (
                      <a
                        key={item.label}
                        href={`#${item.section}`}
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                        }}
                        className="flex items-center gap-2.5 rounded-[6px] p-1.5 text-[13.5px] font-medium text-secondary transition-colors hover:bg-[#F8FAFC] hover:text-primary"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#6E7279]" />
                        <span>{item.label}</span>
                      </a>
                    ) : (
                      <Link
                        key={item.label}
                        to={`/#${item.section}`}
                        role="menuitem"
                        onClick={() => {
                          setOpenMenu(null);
                        }}
                        className="flex items-center gap-2.5 rounded-[6px] p-1.5 text-[13.5px] font-medium text-secondary transition-colors hover:bg-[#F8FAFC] hover:text-primary"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#6E7279]" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 bg-[#FCFCFD] p-5">
                <p className="cw-eyebrow">PLATFORM INFRASTRUCTURE</p>
                <div className="space-y-2.5">
                  {INFRA_ITEMS.map((infra) => (
                    <div
                      key={infra.label}
                      className="rounded-[6px] border border-[#E5E7EB] bg-neutral p-2.5"
                    >
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        <span>{infra.label}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#60646C]">{infra.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#EDEDF0] bg-[#FBFCFD] px-5 py-2.5 text-xs font-medium">
              <a
                href={isLanding ? '#previews' : '/#previews'}
                onClick={() => {
                  setOpenMenu(null);
                }}
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                Explore interactive workspace previews <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={isLanding ? '#pricing' : '/#pricing'}
                onClick={() => {
                  setOpenMenu(null);
                }}
                className="inline-flex items-center gap-1 text-[#60646C] hover:text-secondary"
              >
                Flat monthly workspace pricing <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : null}

        {openMenu === 'solutions' ? (
          <div
            role="menu"
            aria-label="Department solutions menu"
            className="absolute inset-x-0 top-full hidden border-x border-b border-[#EDEDF0] bg-neutral shadow-[0_24px_48px_-16px_rgba(28,32,36,0.14)] md:block"
          >
            <div className="grid grid-cols-3 divide-x divide-[#EDEDF0]">
              <div className="space-y-3 p-5">
                <p className="cw-eyebrow">BY TEAM</p>
                <div className="space-y-2">
                  {DEPARTMENT_SOLUTIONS.map((dept) => (
                    <a
                      key={dept.id}
                      href={isLanding ? '#by-team' : '/#by-team'}
                      role="menuitem"
                      onClick={() => {
                        setOpenMenu(null);
                      }}
                      className="block rounded-[6px] p-2 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <p className="text-[13.5px] font-semibold text-secondary">{dept.title}</p>
                      <p className="text-xs text-[#60646C]">{dept.desc}</p>
                    </a>
                  ))}
                </div>
              </div>

              <div className="col-span-2 p-5">
                <p className="cw-eyebrow mb-3">WORKFLOW PLAYBOOKS</p>
                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={isLanding ? '#x-factors' : '/#x-factors'}
                    onClick={() => {
                      setOpenMenu(null);
                    }}
                    className="rounded-[6px] border border-[#E5E7EB] p-3 hover:bg-[#F8FAFC]"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
                      <Users className="h-3.5 w-3.5 text-primary" /> Multi-Department Hierarchy
                    </p>
                    <p className="mt-1 text-xs text-[#60646C]">
                      Mirror Company -&gt; Department -&gt; Sub-Team access boundaries cleanly.
                    </p>
                  </a>
                  <a
                    href={isLanding ? '#how-to-use' : '/#how-to-use'}
                    onClick={() => {
                      setOpenMenu(null);
                    }}
                    className="rounded-[6px] border border-[#E5E7EB] p-3 hover:bg-[#F8FAFC]"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
                      <Rocket className="h-3.5 w-3.5 text-primary" /> 10-Minute Rollout
                    </p>
                    <p className="mt-1 text-xs text-[#60646C]">
                      Provision workspace roles, leave policies, and CRM stages in three steps.
                    </p>
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {mobileMenuOpen ? (
          <div className="absolute inset-x-0 top-full border-x border-b border-[#EDEDF0] bg-neutral p-4 shadow-[0_18px_36px_rgba(28,32,36,0.12)] md:hidden">
            <div className="space-y-1 border-b border-[#EDEDF0] pb-3">
              <p className="cw-eyebrow px-2 pb-1">INTEGRATED SUITES</p>
              {SHOWCASE_TABS.map((tab) => {
                const Icon = tab.icon;
                return isLanding && onSelectModule ? (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      jumpToModule(tab.id);
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2 py-2 text-left text-sm font-medium text-secondary hover:bg-[#F8FAFC]"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <span>{tab.label}</span>
                  </button>
                ) : (
                  <Link
                    key={tab.id}
                    to="/#previews"
                    onClick={() => {
                      setMobileMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2 py-2 text-sm font-medium text-secondary hover:bg-[#F8FAFC]"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-3 space-y-1 border-b border-[#EDEDF0] pb-3">
              <a
                href={isLanding ? '#x-factors' : '/#x-factors'}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="block rounded-[6px] px-2 py-2 text-sm font-medium text-[#60646C] hover:bg-[#F8FAFC] hover:text-secondary"
              >
                X-Factors
              </a>
              <a
                href={isLanding ? '#how-to-use' : '/#how-to-use'}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="block rounded-[6px] px-2 py-2 text-sm font-medium text-[#60646C] hover:bg-[#F8FAFC] hover:text-secondary"
              >
                How to Use
              </a>
              <a
                href={isLanding ? '#pricing' : '/#pricing'}
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="block rounded-[6px] px-2 py-2 text-sm font-medium text-[#60646C] hover:bg-[#F8FAFC] hover:text-secondary"
              >
                Pricing
              </a>
              <Link
                to="/privacy"
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="block rounded-[6px] px-2 py-2 text-sm font-medium text-[#60646C] hover:bg-[#F8FAFC] hover:text-secondary"
              >
                Privacy Policy
              </Link>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                to="/sign-in"
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
              >
                <Button variant="secondary" size="sm" className="w-full rounded-[6px]">
                  Sign in
                </Button>
              </Link>
              <Link
                to="/sign-up"
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
              >
                <Button size="sm" className="w-full rounded-[6px]">
                  Start free
                </Button>
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
