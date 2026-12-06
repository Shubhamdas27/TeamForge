import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck2,
  Check,
  Code2,
  Database,
  GitBranch,
  Layers,
  Lock,
  MessageSquare,
  Rocket,
  Settings2,
  ShieldCheck,
  Terminal,
  Users,
  Zap,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatLimitLabel, formatMonthlyPrice } from '@/components/billing';
import { Badge, Button } from '@/components/ui';
import { DEFAULT_BILLING_PLANS, WORKSPACE_PLANS } from '@/shared';
import { cn } from '@/utils';
import { type ShowcaseTabId, scrollToElementSafely } from './showcase-tabs';

type TagColor = 'purple' | 'blue' | 'emerald' | 'amber' | 'gold';

const TAG_WRAP_CLASS: Record<TagColor, string> = {
  purple: 'cw-tag-wrap cw-tag-purple',
  blue: 'cw-tag-wrap cw-tag-blue',
  emerald: 'cw-tag-wrap cw-tag-emerald',
  amber: 'cw-tag-wrap cw-tag-amber',
  gold: 'cw-tag-wrap cw-tag-gold',
};

const TAG_ICON_BG_CLASS: Record<TagColor, string> = {
  purple: 'bg-[#7E5BDC]',
  blue: 'bg-[#1875EE]',
  emerald: 'bg-[#159A6C]',
  amber: 'bg-[#F5B73B]',
  gold: 'bg-[#3C2B10]',
};

function SectionTag({
  color,
  icon,
  label,
}: {
  color: TagColor;
  icon: ReactNode;
  label: string;
}) {
  return (
    <span className={TAG_WRAP_CLASS[color]}>
      <span className="cw-section-tag">
        <span
          className={cn(
            'flex h-5 w-5 items-center justify-center rounded-[4px] text-white',
            TAG_ICON_BG_CLASS[color],
          )}
        >
          {icon}
        </span>
        <span>{label}</span>
      </span>
    </span>
  );
}

function BentoFlutedCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col justify-between overflow-hidden rounded-lg border border-[#E0E2E6] bg-neutral shadow-[0_1px_2px_rgba(28,32,36,0.04),0_8px_24px_-12px_rgba(28,32,36,0.12)]">
      <div>
        <div className="flex h-9 items-center justify-between border-b border-[#ECECEF] px-4">
          <span className="cw-eyebrow">{eyebrow}</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#6E7279]" />
        </div>
        <div className="cw-dotted-surface border-b border-[#ECECEF] p-4">{children}</div>
        <div className="p-5">
          <h3 className="font-heading text-[22px] font-bold leading-[1.14] tracking-[-0.03em] text-secondary">
            {title}
          </h3>
          <p className="mt-2 text-sm leading-[1.55] text-[#60646C]">{description}</p>
        </div>
      </div>
      <div aria-hidden="true" className="cw-bento-fluted" />
    </div>
  );
}

const REPLACED_STACK = [
  { tool: 'Workplace Chat', replaces: 'Replaces Slack & Teams', icon: MessageSquare },
  { tool: 'HR & Leave Engine', replaces: 'Replaces BambooHR PTO', icon: CalendarCheck2 },
  { tool: 'CRM Leads Kanban', replaces: 'Replaces Pipedrive', icon: Briefcase },
  { tool: 'Internal Handbook', replaces: 'Replaces Notion Docs', icon: BookOpen },
  { tool: 'Role Telemetry', replaces: 'Replaces Add-on BI', icon: BarChart3 },
] as const;

export function ConsolidatedStackStrip() {
  return (
    <section className="border-t border-[#EDEDF0] bg-neutral">
      <div className="cw-frame cw-dotted-surface px-4 py-8 text-center sm:px-6">
        <p className="cw-eyebrow mb-5">DESIGNED TO CONSOLIDATE 5 PER-SEAT SUBSCRIPTIONS</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {REPLACED_STACK.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.tool}
                className="flex items-center gap-2.5 rounded-[6px] border border-[#E5E7EB] bg-neutral px-3 py-2.5 text-left"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#F3F4F6] text-secondary">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-secondary">{item.tool}</p>
                  <p className="truncate text-[11px] text-[#6E7279]">{item.replaces}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const PURPLE_STEPS = [
  {
    num: '01',
    title: 'Logical workspace_id isolation',
    desc: 'Every PostgreSQL query, Socket.io room, S3 attachment prefix, and Redis key scopes strictly to your verified tenant.',
    panelTitle: 'Verified Tenant Partitioning',
    rows: [
      'PostgreSQL row scope -> WHERE workspace_id = $tenant',
      'Redis pub/sub channel -> ws:{id}:channel:{room}',
      'S3 object key -> tenants/{id}/attachments/*',
    ],
  },
  {
    num: '02',
    title: 'Hierarchical teams & custom RBAC',
    desc: 'Model Company -> Department -> Sub-Team trees and enforce 26+ granular role keys across routes and controls.',
    panelTitle: 'Permission Guard Evaluation',
    rows: [
      'Super Admin -> Full workspace & billing governance',
      'HR Lead -> hr:approve · hr:manage · attendance:read',
      'Sales Lead -> leads:manage · scoring:write',
    ],
  },
  {
    num: '03',
    title: '5-in-1 shared activity graph',
    desc: 'Unite messages, PTO requests, deal stage moves, and SOP publications around the same member directory.',
    panelTitle: 'Cross-Module Signals',
    rows: [
      'Chat mention -> triggers notification & badge counter',
      'Leave approval -> syncs Google Calendar & balance',
      'Deal closed won -> updates dashboard revenue KPIs',
    ],
  },
  {
    num: '04',
    title: 'Flat per-workspace monthly pricing',
    desc: 'Scale your organization cleanly from 5 to 250+ collaborators without multiplying SaaS bills by seat count.',
    panelTitle: 'Predictable Tier Quotas',
    rows: [
      'Free Workspace -> 10 members, 5 channels, 25 leads',
      'Pro ($49/ws) -> Unlimited workflows & Stripe portal',
      'Enterprise ($149/ws) -> Expanded hierarchy & support',
    ],
  },
] as const;

export function PurpleArchitectureBand() {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <section id="x-factors" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10">
          <SectionTag
            color="purple"
            icon={<Database className="h-3 w-3" />}
            label="X-Factors · Architecture"
          />
          <h2 className="mt-4 max-w-2xl font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
            Built around tenant isolation, not bolted-on plugins
          </h2>
          <p className="mt-3 max-w-[60ch] text-[15.5px] leading-[1.6] text-[#60646C]">
            Every module inside TeamForge shares one PostgreSQL + Prisma tenant model, one custom
            RBAC engine, and one flat monthly workspace bill.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {PURPLE_STEPS.map((step, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => {
                    setActiveIdx(idx);
                  }}
                  className={cn(
                    'relative w-full overflow-hidden rounded-lg border px-4 py-3.5 text-left transition-colors',
                    selected
                      ? 'border-[#7E5BDC]/40 bg-[#F8F6FF]'
                      : 'border-[#EDEDF0] bg-neutral hover:bg-[#FBFCFD]',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'font-mono text-xs font-bold',
                        selected ? 'text-[#7E5BDC]' : 'text-[#6E7279]',
                      )}
                    >
                      {step.num}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-secondary">{step.title}</p>
                        {selected ? (
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#7E5BDC]">
                            {step.panelTitle}
                          </span>
                        ) : null}
                      </div>
                      {selected ? (
                        <>
                          <p className="mt-1.5 text-xs leading-5 text-[#60646C]">{step.desc}</p>
                          <div className="mt-2.5 space-y-1.5">
                            {step.rows.map((row) => (
                              <div
                                key={row}
                                className="flex items-center gap-2 rounded-[5px] border border-[#E6DFFA] bg-neutral px-2.5 py-1.5 font-mono text-[11px] text-secondary"
                              >
                                <Check className="h-3 w-3 shrink-0 text-[#7E5BDC]" />
                                <span className="truncate">{row}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#7E5BDC]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="relative lg:col-span-7">
            <div className="cw-mosaic-purple relative rounded-lg border border-[#D9D0F8] p-4 sm:p-5">
              <div className="cw-sticker-right absolute -top-3 right-5 z-10 px-3 py-1.5">
                <p className="cw-eyebrow">TENANT BOUNDARY</p>
                <p className="text-xs font-bold text-[#2C1D52]">0 Cross-Workspace Leaks</p>
              </div>

              <div className="mt-2 overflow-hidden rounded-lg border border-[#E0D9FA] bg-neutral shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDEDF0] bg-[#FCFCFD] px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#1875EE]" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
                      Interactive Architecture Flowchart
                    </span>
                  </div>
                  <a
                    href="/diagrams/teamforge-architecture.html?theme=light"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-[#D9DBE0] bg-neutral px-2.5 py-1 text-[11px] font-semibold text-secondary transition-colors hover:border-[#7E5BDC] hover:text-[#7E5BDC]"
                  >
                    Open Fullscreen Flowchart
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="h-[360px] w-full bg-neutral sm:h-[430px]">
                  <iframe
                    src="/diagrams/teamforge-architecture.html?theme=light&embed=1"
                    title="TeamForge Multi-Tenant Architecture Flowchart"
                    loading="lazy"
                    className="h-full w-full border-0 bg-neutral"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-10 overflow-hidden rounded-lg border border-[#B5A0F0] bg-[#C5B3F6] p-6 sm:p-8">
          <div className="mb-4 inline-block -rotate-1 rounded border border-[#2C1D52] bg-neutral px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-[#2C1D52]">
            unified core
          </div>
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="font-heading text-[24px] font-bold leading-[1.1] tracking-[-0.03em] text-[#2C1D52] sm:text-[32px]">
                Fewer subscriptions, zero context switching
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-6 text-[#2C1D52]/85">
                Instead of paying five vendors and stitching fragile webhooks, TeamForge routes
                chat, HR, CRM leads, documentation, and KPIs through a single workspace record.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:col-span-5">
              {[
                { label: 'Input Channels', value: 'Chat · HR · CRM · Wiki' },
                { label: 'Isolation Model', value: 'workspace_id Scoped' },
                { label: 'Access Enforcement', value: '26+ RBAC Keys' },
                { label: 'Billing Model', value: '$0 Per-Seat Tax' },
              ].map((cell) => (
                <div
                  key={cell.label}
                  className="rounded-[6px] border border-[#2C1D52]/20 bg-white/85 p-3"
                >
                  <p className="cw-eyebrow text-[#2C1D52]/75">{cell.label}</p>
                  <p className="mt-1 text-xs font-bold text-[#2C1D52]">{cell.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <BentoFlutedCard
            eyebrow="TENANT ISOLATION"
            title="Scoped down to the query"
            description="Every REST handler requires an authenticated Clerk session and active workspace context header."
          >
            <div className="space-y-1.5 font-mono text-[11px] text-secondary">
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span>X-Workspace-Id</span>
                <span className="font-semibold text-[#159A6C]">Enforced</span>
              </div>
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span>Cross-tenant read</span>
                <span className="font-semibold text-[#EF4444]">403 Blocked</span>
              </div>
            </div>
          </BentoFlutedCard>

          <BentoFlutedCard
            eyebrow="ROLE MATRIX"
            title="Custom permissions per team"
            description="Create tailored roles balancing chat moderation, PTO approvals, lead ownership, and wiki publishing."
          >
            <div className="space-y-1.5 text-[11px] text-secondary">
              {[
                { key: 'hr:approve', enabled: true },
                { key: 'kb:publish', enabled: true },
                { key: 'billing:manage', enabled: false },
              ].map((perm) => (
                <div
                  key={perm.key}
                  className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5 font-mono"
                >
                  <span>{perm.key}</span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                      perm.enabled ? 'bg-[#7E5BDC]/15 text-[#7E5BDC]' : 'bg-[#F3F4F6] text-[#6E7279]',
                    )}
                  >
                    {perm.enabled ? 'Allow' : 'Owner only'}
                  </span>
                </div>
              ))}
            </div>
          </BentoFlutedCard>

          <BentoFlutedCard
            eyebrow="REDIS ENGINE"
            title="Sub-50ms realtime fanout"
            description="Redis pub/sub scales Socket.io presence cleanly while caching heavy dashboard metrics for 5 minutes."
          >
            <div className="space-y-1.5 text-[11px] text-secondary">
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span className="font-medium">Socket.io Fanout</span>
                <span className="font-mono font-semibold text-primary">Connected</span>
              </div>
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span className="font-medium">Dashboard Cache TTL</span>
                <span className="font-mono font-semibold text-secondary">5m window</span>
              </div>
            </div>
          </BentoFlutedCard>
        </div>
      </div>
    </section>
  );
}

const SUITE_ITEMS = [
  {
    num: '01',
    label: 'Team Chat',
    title: 'Channels, DMs, threads & markdown over Socket.io',
    desc: 'Organize public or private department channels with @mentions, emoji reactions, thread replies, and S3 attachments.',
    image: '/previews/chat.png',
    isCode: false,
  },
  {
    num: '02',
    label: 'HR Portal',
    title: 'Leave balances, approvals, holidays & attendance',
    desc: 'Configure paid/sick policies, track accrued days, approve PTO queues in one click, and view company holidays.',
    image: '/previews/hr.png',
    isCode: false,
  },
  {
    num: '03',
    label: 'CRM Pipeline',
    title: 'Kanban deal stages, lead scoring & CSV tools',
    desc: 'Drag deals across customizable pipeline stages, apply automated scoring rules, and import/export CSV batches.',
    image: '/previews/leads.png',
    isCode: false,
  },
  {
    num: '04',
    label: 'REST API',
    title: 'Typed API contracts with shared Zod validation',
    desc: 'Every endpoint validates payloads across shared frontend & backend Zod schemas with clean JSON envelopes.',
    image: '/previews/dashboard.png',
    isCode: true,
  },
] as const;

export function BlueSuitesBand({
  onSelectModule,
}: {
  onSelectModule: (tab: ShowcaseTabId) => void;
}) {
  const [activeSuiteIdx, setActiveSuiteIdx] = useState(0);
  const activeSuite = SUITE_ITEMS[activeSuiteIdx] ?? SUITE_ITEMS[0];

  const DIAMOND_TILES = [
    { label: 'Chat', idx: 0, icon: MessageSquare },
    { label: 'HR', idx: 1, icon: CalendarCheck2 },
    { label: 'CRM', idx: 2, icon: Briefcase },
    { label: 'API', idx: 3, icon: Code2 },
    { label: 'Calendar', idx: 1, icon: Calendar },
    { label: 'Teams', idx: 0, icon: Users },
  ] as const;

  return (
    <section id="features" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionTag
              color="blue"
              icon={<Layers className="h-3 w-3" />}
              label="Integrated Suites"
            />
            <h2 className="mt-4 font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
              Keep every workflow in one shared place
            </h2>
            <p className="mt-3 max-w-[60ch] text-[15.5px] leading-[1.6] text-[#60646C]">
              Switch seamlessly between live engineering chat, manager HR approvals, CRM deal
              execution, and API automation without exporting spreadsheets between tools.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:col-span-5">
            {DIAMOND_TILES.map((tile) => {
              const Icon = tile.icon;
              const isHighlighted = tile.idx === activeSuiteIdx;
              return (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => {
                    setActiveSuiteIdx(tile.idx);
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-all',
                    isHighlighted
                      ? 'border-primary bg-primary/10 text-primary shadow-xs'
                      : 'border-[#E5E7EB] bg-[#FBFCFD] text-[#60646C] hover:border-[#D0D5DD] hover:text-secondary',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-semibold">{tile.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="cw-mosaic-blue rounded-lg border border-[#C7DDFF] p-4 sm:p-6 lg:col-span-7">
            {activeSuite.isCode ? (
              <div className="overflow-hidden rounded-lg border border-[#1C2024] bg-[#161822] text-white shadow-md">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-white/60">
                  <span className="font-mono">POST /api/v1/leads</span>
                  <span className="rounded bg-primary/20 px-2 py-0.5 font-mono text-[10px] text-[#93C5FD]">
                    Zod Validated
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E2E8F0]">
                  {`curl -X POST https://api.teamforge.app/api/v1/leads \\
  -H "Authorization: Bearer <clerk_jwt>" \\
  -H "X-Workspace-Id: ws_acme_cloud_hq" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Dr. Priya Nair",
    "company": "Helios Robotics",
    "stageId": "st_proposal",
    "value": 64000,
    "source": "referral"
  }'`}
                </pre>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#D9DBE0] bg-neutral shadow-md">
                <div className="aspect-[1440/860] w-full overflow-hidden">
                  <img
                    src={activeSuite.image}
                    alt={activeSuite.title}
                    className="block h-full w-full object-cover object-top"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5 lg:col-span-5">
            {SUITE_ITEMS.map((item, idx) => {
              const selected = idx === activeSuiteIdx;
              const targetTab: ShowcaseTabId =
                idx === 0 ? 'chat' : idx === 1 ? 'hr' : idx === 2 ? 'leads' : 'dashboard';
              return (
                <div
                  key={item.num}
                  className={cn(
                    'relative overflow-hidden rounded-lg border transition-colors',
                    selected ? 'border-primary/40 bg-[#F4F8FF]' : 'border-[#EDEDF0] bg-neutral',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSuiteIdx(idx);
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3.5 text-left"
                  >
                    <span
                      className={cn(
                        'font-mono text-xs font-bold',
                        selected ? 'text-primary' : 'text-[#6E7279]',
                      )}
                    >
                      {item.num}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-secondary">{item.title}</p>
                      {selected ? (
                        <p className="mt-1.5 text-xs leading-5 text-[#60646C]">{item.desc}</p>
                      ) : null}
                    </div>
                  </button>
                  {selected ? (
                    <div className="px-11 pb-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectModule(targetTab);
                          scrollToElementSafely('previews');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        Inspect full {item.label} view <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <BentoFlutedCard
            eyebrow="REALTIME THREADING"
            title="Focused discussions & pins"
            description="Keep channel noise low with threaded replies, @member mentions, emoji reactions, and pinned announcements."
          >
            <div className="space-y-1.5 text-xs text-secondary">
              <div className="rounded border border-[#E5E7EB] bg-[#FFFBEB] px-2.5 py-1.5 font-medium">
                Pinned · p95 latency dropped 42ms -&gt; 11ms
              </div>
              <div className="rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5 text-[11px] text-[#60646C]">
                3 thread replies · 6 reactions
              </div>
            </div>
          </BentoFlutedCard>

          <BentoFlutedCard
            eyebrow="HR WORKFLOWS"
            title="Balance checks & approvals"
            description="Managers review requests alongside remaining leave allowances and regional holiday dates."
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span className="font-medium text-secondary">Annual Leave · 3d</span>
                <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                  Approve
                </span>
              </div>
              <div className="rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5 text-[11px] text-[#60646C]">
                14 of 18 days remaining
              </div>
            </div>
          </BentoFlutedCard>

          <BentoFlutedCard
            eyebrow="SCORING RULES"
            title="Prioritize high-intent deals"
            description="Configure source, value, and stage weighting so sales reps focus on ready-to-close pipeline."
          >
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5">
                <span className="font-medium text-secondary">Helios Robotics · $64k</span>
                <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#159A6C]">
                  92 pts
                </span>
              </div>
              <div className="rounded border border-[#E5E7EB] bg-neutral px-2.5 py-1.5 text-[11px] text-[#60646C]">
                Stage: Proposal · Assignee: Aarav Rao
              </div>
            </div>
          </BentoFlutedCard>
        </div>
      </div>
    </section>
  );
}

const KB_TABS = [
  {
    id: 'author',
    label: 'Rich Authoring',
    note: 'Tiptap WYSIWYG + Markdown editor supporting code blocks, tables, and embedded images.',
  },
  {
    id: 'review',
    label: 'Review Workflow',
    note: 'Structured Draft -> In-Review -> Published approvals restricted by kb:publish permissions.',
  },
  {
    id: 'diffs',
    label: 'Version Diffs',
    note: 'Every save snapshots content cleanly so editors can compare line revisions anytime.',
  },
  {
    id: 'banners',
    label: 'Pinned Banners',
    note: 'Promote vital runbooks directly into a dismissible workspace announcement banner.',
  },
] as const;

export function EmeraldKbBand() {
  const [activeTabId, setActiveTabId] = useState<(typeof KB_TABS)[number]['id']>('author');
  const activeTab = KB_TABS.find((t) => t.id === activeTabId) ?? KB_TABS[0];

  return (
    <section id="kb-governance" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8">
          <SectionTag
            color="emerald"
            icon={<BookOpen className="h-3 w-3" />}
            label="Knowledge Base"
          />
          <h2 className="mt-4 max-w-2xl font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
            The clearest SOP is the one everyone can find.
          </h2>
          <p className="mt-3 max-w-[60ch] text-[15.5px] leading-[1.6] text-[#60646C]">
            Write internal documentation in rich text or Markdown, gate sensitive runbooks to
            specific teams, and audit every revision with version history diffs.
          </p>
        </div>

        <div className="mb-8 grid grid-cols-1 border border-[#EDEDF0] bg-[#FCFCFD] md:grid-cols-2 md:divide-x md:divide-[#EDEDF0]">
          <div className="p-4 sm:p-5">
            <p className="text-sm font-semibold text-secondary">Team-Scoped vs. Workspace-Wide</p>
            <p className="mt-1 text-xs leading-5 text-[#60646C]">
              Keep onboarding docs open workspace-wide while limiting incident playbooks strictly to
              Engineering team members.
            </p>
          </div>
          <div className="border-t border-[#EDEDF0] p-4 sm:p-5 md:border-t-0">
            <p className="text-sm font-semibold text-secondary">Published Comments &amp; Announcements</p>
            <p className="mt-1 text-xs leading-5 text-[#60646C]">
              Collaborate with inline page comments and pin high-priority policies directly above
              module views.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#D3F3E4] bg-neutral">
          <div className="grid grid-cols-2 border-b border-[#EDEDF0] bg-[#FBFCFD] sm:grid-cols-4">
            {KB_TABS.map((tab) => {
              const selected = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTabId(tab.id);
                  }}
                  className={cn(
                    'relative border-b border-r border-[#EDEDF0] px-3 py-3 text-xs font-semibold transition-colors last:border-r-0 sm:border-b-0 sm:text-[13.5px]',
                    selected
                      ? 'bg-neutral text-[#159A6C]'
                      : 'text-[#60646C] hover:bg-neutral hover:text-secondary',
                  )}
                >
                  {tab.label}
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#159A6C]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="cw-mosaic-emerald p-4 sm:p-6">
            <div className="mx-auto max-w-4xl overflow-hidden rounded-lg border border-[#BCEBD7] bg-neutral shadow-sm">
              <div className="aspect-[1440/860] w-full overflow-hidden">
                <img
                  src="/previews/kb.png"
                  alt="TeamForge real Knowledge Base editor showing Production Incident Runbook v4"
                  className="block h-full w-full object-cover object-top"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDEDF0] bg-[#FCFCFD] px-4 py-2.5 text-xs text-[#60646C]">
                <span className="font-semibold text-[#0B3527]">{activeTab.label}:</span>
                <span className="flex-1 text-left">{activeTab.note}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-lg border border-[#4CD09B] bg-[#79E2B6] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="max-w-2xl font-heading text-lg font-semibold leading-[1.3] tracking-[-0.02em] text-[#0B3527] sm:text-[21px]">
              “Stop hunting through Slack threads for onboarding steps — publish signed-off SOPs
              once, pin critical updates, and inspect version diffs before every rollout.”
            </p>
            <div className="shrink-0 rounded-[6px] border border-[#0B3527]/20 bg-white/80 px-4 py-2.5 text-left">
              <p className="cw-eyebrow text-[#0B3527]/80">KNOWLEDGE GOVERNANCE</p>
              <p className="mt-0.5 text-xs font-bold text-[#0B3527]">
                Draft -&gt; Review -&gt; Version v4
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const WALKTHROUGH_STEPS = [
  {
    num: '01',
    title: 'Create workspace & structure teams',
    desc: 'Sign up via Clerk, create your workspace in seconds, organize departments & sub-teams, and invite members with custom RBAC roles.',
    tabId: 'dashboard' as ShowcaseTabId,
    bullets: [
      'Provision isolated workspace slug & timezone',
      'Nest Engineering, People Ops & Revenue teams',
      'Assign prebuilt or custom role permissions',
    ],
  },
  {
    num: '02',
    title: 'Configure channels, HR policies & CRM stages',
    desc: 'Set up public/private channels, customize annual/sick leave types and regional holidays, and define deal stages + scoring weights.',
    tabId: 'hr' as ShowcaseTabId,
    bullets: [
      'Create #general, #engineering & team channels',
      'Publish company holiday calendar & leave allocations',
      'Customize Kanban pipeline stages & scoring rules',
    ],
  },
  {
    num: '03',
    title: 'Operate daily & monitor live KPIs',
    desc: 'Approve time-off requests, advance CRM deals, publish SOP runbooks with diffs, and inspect role-scoped conversion & attendance metrics.',
    tabId: 'leads' as ShowcaseTabId,
    bullets: [
      'One-click PTO approvals synced to balances',
      'Track deal conversion across pipeline columns',
      'View All-Workspace, Team, or Personal dashboards',
    ],
  },
] as const;

export function AmberWalkthroughBand({
  onSelectModule,
}: {
  onSelectModule: (tab: ShowcaseTabId) => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const current = WALKTHROUGH_STEPS[stepIdx] ?? WALKTHROUGH_STEPS[0];

  return (
    <section id="how-to-use" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10">
          <SectionTag color="amber" icon={<Rocket className="h-3 w-3" />} label="How to Use" />
          <h2 className="mt-4 max-w-2xl font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
            Up and running across every team in under 10 minutes
          </h2>
          <p className="mt-3 max-w-[60ch] text-[15.5px] leading-[1.6] text-[#60646C]">
            Follow three guided steps to unify internal communication, HR operations, revenue
            pipelines, and executive dashboards inside TeamForge.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-5">
            {WALKTHROUGH_STEPS.map((item, idx) => {
              const selected = idx === stepIdx;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                  }}
                  className={cn(
                    'relative w-full overflow-hidden rounded-lg border px-4 py-4 text-left transition-colors',
                    selected
                      ? 'border-[#F5B73B] bg-[#FFFBEB]'
                      : 'border-[#EDEDF0] bg-neutral hover:bg-[#FBFCFD]',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'font-mono text-xs font-bold',
                        selected ? 'text-[#9A6700]' : 'text-[#6E7279]',
                      )}
                    >
                      {item.num}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-secondary">{item.title}</p>
                      {selected ? (
                        <p className="mt-1.5 text-xs leading-5 text-[#60646C]">{item.desc}</p>
                      ) : null}
                    </div>
                  </div>
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F5B73B]"
                    />
                  ) : null}
                </button>
              );
            })}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onSelectModule(current.tabId);
                  scrollToElementSafely('previews');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6700] hover:underline"
              >
                Jump to real app preview for Step {current.num} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="relative lg:col-span-7">
            <div className="cw-mosaic-amber relative rounded-lg border border-[#F5D688] p-5 sm:p-6">
              <div className="cw-sticker-right absolute -top-3 right-5 px-3 py-1.5">
                <p className="cw-eyebrow">ROLLOUT TIME</p>
                <p className="text-xs font-bold text-[#5C3D05]">Under 10 Minutes</p>
              </div>

              <div className="mt-2 overflow-hidden rounded-lg border border-[#EAD49E] bg-neutral shadow-sm">
                <div className="aspect-[1440/860] w-full overflow-hidden border-b border-[#EDEDF0]">
                  <img
                    src="/previews/dashboard.png"
                    alt="TeamForge executive analytics dashboard used during daily operations"
                    className="block h-full w-full object-cover object-top"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 bg-[#FCFCFD] p-3.5 sm:grid-cols-3">
                  {current.bullets.map((bullet) => (
                    <div
                      key={bullet}
                      className="flex items-start gap-1.5 rounded border border-[#EDEDF0] bg-neutral px-2.5 py-2 text-[11px] font-medium text-secondary"
                    >
                      <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#B47800]" />
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TEAM_PLAYBOOKS = [
  {
    id: 'eng',
    num: '01',
    tabLabel: 'Engineering',
    title: 'Engineering & Platform Ops',
    summary:
      'Keep release discussions, pinned latency alerts, and PostgreSQL/Redis incident runbooks cleanly searchable inside one tenant.',
    bullets: [
      'Department-scoped channels & release threads',
      'Team-restricted SOP runbooks & Markdown code blocks',
      'Instant notifications & mention filters across shifts',
    ],
    targetTab: 'chat' as ShowcaseTabId,
  },
  {
    id: 'hr',
    num: '02',
    tabLabel: 'People & HR',
    title: 'People Operations & Compliance',
    summary:
      'Manage annual & sick balances, holiday calendars, attendance clock-ins, reviews, payroll records, and onboarding templates natively.',
    bullets: [
      'Automatic balance checks before manager approval',
      'Regional & workspace-wide holiday calendar sync',
      'Audit trail with reviewer notes & status badges',
    ],
    targetTab: 'hr' as ShowcaseTabId,
  },
  {
    id: 'sales',
    num: '03',
    tabLabel: 'Sales & GTM',
    title: 'Revenue & Pipeline Execution',
    summary:
      'Track outbound and inbound prospects across configurable Kanban columns with automated score badges and CSV workflows.',
    bullets: [
      'Drag-and-drop deals across custom weighted stages',
      'Lead scoring rules + multi-field instant filter bar',
      'Won/lost funnel conversion & deal value telemetry',
    ],
    targetTab: 'leads' as ShowcaseTabId,
  },
  {
    id: 'exec',
    num: '04',
    tabLabel: 'Leadership',
    title: 'Founders & Executives',
    summary:
      'Inspect organization-wide attendance, pending leave load, closed-won revenue, and PostgreSQL/Redis health without per-seat upsells.',
    bullets: [
      'All-Workspace, Team, and Personal view scopes',
      'Configurable widget order & Redis 5m caching',
      'Flat monthly workspace pricing via Stripe Customer Portal',
    ],
    targetTab: 'dashboard' as ShowcaseTabId,
  },
] as const;

export function DepartmentPlaybooksBand({
  onSelectModule,
}: {
  onSelectModule: (tab: ShowcaseTabId) => void;
}) {
  const [selectedId, setSelectedId] = useState<(typeof TEAM_PLAYBOOKS)[number]['id']>('eng');
  const active = TEAM_PLAYBOOKS.find((t) => t.id === selectedId) ?? TEAM_PLAYBOOKS[0];

  return (
    <section id="by-team" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-8">
          <SectionTag
            color="blue"
            icon={<Settings2 className="h-3 w-3" />}
            label="Solutions by Department"
          />
          <h2 className="mt-4 font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
            Shaped around how each team works
          </h2>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#EDEDF0] bg-neutral">
          <div className="grid grid-cols-2 border-b border-[#EDEDF0] bg-[#FBFCFD] sm:grid-cols-5">
            {TEAM_PLAYBOOKS.map((team) => {
              const selected = team.id === selectedId;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(team.id);
                  }}
                  className={cn(
                    'relative border-b border-r border-[#EDEDF0] px-3 py-3.5 text-left text-xs font-semibold transition-colors sm:border-b-0 sm:px-4 sm:text-[13.5px]',
                    selected
                      ? 'bg-neutral text-secondary'
                      : 'text-[#60646C] hover:bg-neutral hover:text-secondary',
                  )}
                >
                  <span className="mr-1.5 font-mono text-[11px] text-primary">{team.num}</span>
                  <span>{team.tabLabel}</span>
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                    />
                  ) : null}
                </button>
              );
            })}
            <Link
              to="/sign-up"
              className="col-span-2 flex items-center justify-center gap-1.5 bg-[#FCFCFD] px-4 py-3.5 text-xs font-semibold text-primary transition-colors hover:bg-[#F4F8FF] sm:col-span-1 sm:text-[13.5px]"
            >
              <span>Create workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <p className="cw-eyebrow text-primary">
                {active.num} / {active.tabLabel.toUpperCase()}
              </p>
              <h3 className="font-heading text-[24px] font-bold leading-[1.14] tracking-[-0.03em] text-secondary sm:text-[28px]">
                {active.title}
              </h3>
              <p className="text-sm leading-6 text-[#60646C]">{active.summary}</p>
              <ul className="space-y-2 text-xs font-medium text-secondary">
                {active.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/sign-up">
                  <Button size="md" className="h-10 rounded-[8px] px-4 text-sm font-semibold">
                    Start free trial
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onSelectModule(active.targetTab);
                    scrollToElementSafely('previews');
                  }}
                  className="cw-btn-secondary inline-flex h-10 items-center rounded-[8px] px-4 text-sm font-semibold transition-colors"
                >
                  Preview {active.tabLabel} view
                </button>
              </div>
            </div>

            <div className="cw-mosaic-blue rounded-lg border border-[#C7DDFF] p-4 lg:col-span-6">
              <div className="cw-dotted-surface rounded-[6px] border border-[#DCE8FA] bg-neutral p-4">
                <div className="mb-3 flex items-center justify-between border-b border-[#EDEDF0] pb-2">
                  <span className="cw-eyebrow">ACTIVE WORKSPACE ROLE CONTEXT</span>
                  <span className="inline-flex items-center gap-1 rounded bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold text-[#159A6C]">
                    <Lock className="h-2.5 w-2.5" /> Scoped Active
                  </span>
                </div>
                <div className="space-y-2">
                  {active.bullets.map((bullet, i) => (
                    <div
                      key={bullet}
                      className="flex items-center justify-between rounded border border-[#E5E7EB] bg-neutral px-3 py-2 text-xs text-secondary"
                    >
                      <span>{bullet}</span>
                      <span className="font-mono text-[10px] text-[#6E7279]">0{i + 1}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PricingBand() {
  return (
    <section id="pricing" className="scroll-mt-16 border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame px-4 py-14 sm:px-6 sm:py-20">
        <div className="mb-10">
          <SectionTag
            color="blue"
            icon={<Zap className="h-3 w-3" />}
            label="Flat Workspace Pricing"
          />
          <h2 className="mt-4 font-heading text-[28px] font-bold leading-[1.08] tracking-[-1.33px] text-secondary sm:text-[38px]">
            Simple Per-Workspace Pricing
          </h2>
          <p className="mt-3 max-w-[60ch] text-[15.5px] leading-[1.6] text-[#60646C]">
            Start free with core collaboration, then upgrade your entire workspace anytime via
            Stripe without per-seat charges.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {DEFAULT_BILLING_PLANS.map((plan) => {
            const isPro = plan.slug === WORKSPACE_PLANS.PRO;
            return (
              <div
                key={plan.slug}
                className={cn(
                  'flex flex-col justify-between overflow-hidden rounded-lg border bg-neutral',
                  isPro
                    ? 'border-primary shadow-[0_1px_2px_rgba(28,32,36,0.04),0_12px_28px_-12px_rgba(24,117,238,0.22)] ring-1 ring-primary/20'
                    : 'border-[#E0E2E6] shadow-[0_1px_2px_rgba(28,32,36,0.04)]',
                )}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-lg font-bold text-secondary">{plan.name}</h3>
                    {isPro ? <Badge variant="info">Most Popular</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#60646C]">{plan.description}</p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="font-heading text-[36px] font-bold leading-[43px] tracking-[-1.12px] text-secondary">
                      {formatMonthlyPrice(plan.monthlyPriceCents)}
                    </span>
                    <span className="text-xs text-[#60646C]">per workspace / month</span>
                  </div>

                  <div className="mt-5 space-y-1 rounded-[6px] border border-[#E5E7EB] bg-[#FCFCFD] p-3 text-xs text-[#60646C]">
                    <p>{formatLimitLabel(plan.maxMembers, 'members')}</p>
                    <p>{formatLimitLabel(plan.maxChannels, 'channels')}</p>
                    <p>{formatLimitLabel(plan.maxLeads, 'CRM leads')}</p>
                    <p>{formatLimitLabel(plan.maxPages, 'wiki pages')}</p>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-xs text-[#60646C]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#EDEDF0] bg-[#FBFCFD] p-5">
                  <Link to="/sign-up" className="block">
                    <Button
                      size="lg"
                      className="h-11 w-full rounded-[8px] font-semibold"
                      variant={isPro ? 'primary' : 'secondary'}
                    >
                      Get Started with {plan.name}
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function GoldStackBand() {
  return (
    <section className="border-b border-[#EDEDF0] bg-neutral">
      <div className="cw-frame cw-mosaic-gold px-4 py-14 sm:px-8 sm:py-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div>
              <SectionTag
                color="gold"
                icon={<ShieldCheck className="h-3 w-3" />}
                label="Architecture & Ownership"
              />
              <h2 className="mt-4 font-heading text-[30px] font-bold leading-[1.06] tracking-[-1.33px] text-[#3C2B10] sm:text-[40px]">
                Run all 5 modules on one predictable bill
              </h2>
              <p className="mt-3 max-w-lg text-[15px] leading-[1.6] text-[#3C2B10]/85">
                Deploy across multi-tenant PostgreSQL schemas, Socket.io + Redis clusters, and
                Stripe flat workspace tiers without fragmented vendor sprawl.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/sign-up"
                className="cw-btn-gold-dark inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-semibold transition-colors"
              >
                Create free workspace <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#previews"
                className="cw-btn-gold-light inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-semibold transition-colors"
              >
                Explore live previews
              </a>
            </div>

            <div className="grid grid-cols-2 border border-[#3C2B10]/20 bg-white/35">
              {[
                { val: '5 SUITES', label: 'Unified Modules' },
                { val: '26+ KEYS', label: 'Custom RBAC Matrix' },
                { val: 'TENANT ID', label: 'PostgreSQL Isolation' },
                { val: '$0 / SEAT', label: 'Flat Workspace Tier' },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={cn(
                    'p-4',
                    idx % 2 === 0 && 'border-r border-[#3C2B10]/20',
                    idx < 2 && 'border-b border-[#3C2B10]/20',
                  )}
                >
                  <p className="font-heading text-xl font-bold text-[#3C2B10]">{stat.val}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#3C2B10]/80">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#3C2B10] bg-[#16120B] text-white shadow-[0_18px_36px_-12px_rgba(60,43,16,0.38)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-white/60">
                <span className="flex items-center gap-2 font-mono">
                  <Terminal className="h-3.5 w-3.5 text-[#FFCB47]" /> ARCHITECTURE.md
                </span>
                <span className="font-mono text-[10px] text-[#FFCB47]">v1.0 Runtime</span>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#F5EFE2]">
                {`# TeamForge Unified Control Plane
- Auth:       Clerk JWT -> Member & Role Resolver
- Database:   PostgreSQL + Prisma (workspace_id scoped)
- Realtime:   Socket.io + Redis Pub/Sub Rooms
- Portal HR:  Leave Balances · Approvals · Holidays
- CRM Leads:  Kanban Stages · Scoring · CSV Batch
- Knowledge:  Tiptap Editor · Version Diffs · Pinning
- Billing:    Stripe Flat Workspace Subscriptions`}
              </pre>
            </div>

            <div className="flex flex-wrap gap-2">
              {['STRICT ZOD SCHEMAS', 'REDIS METRIC CACHE', 'S3 PRESIGNED UPLOADS'].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded bg-[#3C2B10] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-wider text-white"
                >
                  <GitBranch className="h-3 w-3 text-[#FFCB47]" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
