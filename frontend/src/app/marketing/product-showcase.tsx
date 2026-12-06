import { CheckCircle2, Lock } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/utils';
import { SHOWCASE_TABS, type ShowcaseTabId } from './showcase-tabs';

export interface ProductShowcaseProps {
  activeTab?: ShowcaseTabId;
  onTabChange?: (tab: ShowcaseTabId) => void;
}

export function ProductShowcase({ activeTab: controlledTab, onTabChange }: ProductShowcaseProps) {
  const [internalTab, setInternalTab] = useState<ShowcaseTabId>('dashboard');
  const activeTab = controlledTab ?? internalTab;
  const activeMeta = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0];

  const handleSelectTab = (tabId: ShowcaseTabId) => {
    setInternalTab(tabId);
    onTabChange?.(tabId);
  };

  return (
    <div className="relative sm:pt-10">
      <div className="mb-3 flex flex-wrap items-center gap-2.5 sm:hidden">
        <div className="cw-sticker-left px-3 py-1.5 text-[11px] font-semibold tracking-tight text-secondary">
          <span className="text-[#6E7279]">REAL BUILD ·</span> 5 INTEGRATED SUITES
        </div>
        <div className="cw-sticker-right px-3 py-1.5 text-[11px] font-semibold tracking-tight text-secondary">
          <span className="text-[#6E7279]">BILLING ·</span> $0 PER-SEAT TAX
        </div>
      </div>

      <div className="pointer-events-none absolute top-1 right-5 z-20 hidden items-center gap-3 sm:flex">
        <div className="cw-sticker-left px-3 py-1.5 text-left">
          <p className="cw-eyebrow">ACME CLOUD HQ</p>
          <p className="text-xs font-bold text-secondary">5 Real Suites Captured</p>
        </div>
        <div className="cw-sticker-right px-3 py-1.5 text-left">
          <p className="cw-eyebrow">WORKSPACE PRICING</p>
          <p className="text-xs font-bold text-primary">$0 Per-Seat Tax</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#EDEDF0] bg-neutral shadow-[0_1px_2px_rgba(28,32,36,0.04),0_16px_40px_-16px_rgba(28,32,36,0.14)]">
        <div
          className="grid grid-cols-5 border-b border-[#EDEDF0] bg-[#FBFCFD]"
          role="tablist"
          aria-label="Product module previews"
        >
          {SHOWCASE_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  handleSelectTab(tab.id);
                }}
                className={cn(
                  'relative flex h-14 items-center justify-center gap-2 border-r border-[#EDEDF0] px-2 text-xs transition-colors last:border-r-0 sm:px-3 sm:text-[13.5px]',
                  selected
                    ? 'bg-neutral font-semibold text-secondary'
                    : 'bg-[#FBFCFD] font-medium text-[#60646C] hover:bg-neutral hover:text-secondary',
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    selected ? 'text-primary' : 'text-[#6E7279]',
                  )}
                />
                <span className="sr-only truncate sm:not-sr-only">{tab.label}</span>
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {activeMeta ? (
          <>
            <div
              role="tabpanel"
              aria-label={activeMeta.label}
              className="aspect-[1440/860] w-full overflow-hidden bg-neutral"
            >
              <img
                src={activeMeta.imageSrc}
                alt={activeMeta.imageAlt}
                className="block h-full w-full object-cover object-top"
                loading="eager"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDEDF0] bg-[#FCFCFD] px-4 py-3 text-left text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] bg-neutral px-2 py-0.5 font-mono text-[11px] text-[#60646C]">
                  <Lock className="h-2.5 w-2.5 text-success" />
                  app.teamforge.workspace/{activeMeta.urlSlug}
                </span>
                <span className="font-medium text-secondary">{activeMeta.caption}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {activeMeta.highlights.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#60646C]"
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0 text-primary" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
