import { ArrowRight, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BlurText, LenisProvider } from '@/components/motion';
import { Button } from '@/components/ui';
import {
  AmberWalkthroughBand,
  BlueSuitesBand,
  ConsolidatedStackStrip,
  DepartmentPlaybooksBand,
  EmeraldKbBand,
  GoldStackBand,
  PricingBand,
  PurpleArchitectureBand,
} from './chatwoot-sections';
import { ProductShowcase } from './product-showcase';
import { type ShowcaseTabId, scrollToElementSafely } from './showcase-tabs';
import { SiteFooter } from './site-footer';
import { SiteNavbar } from './site-navbar';

const HERO_HEADLINE = 'Chat, HR Portal, CRM Pipeline & Docs in One Workspace';

export function LandingPage() {
  const [selectedModule, setSelectedModule] = useState<ShowcaseTabId>('dashboard');
  const location = useLocation();

  useEffect(() => {
    const hashId = location.hash.replace(/^#/, '');
    if (hashId.length > 0) {
      scrollToElementSafely(hashId);
    }
  }, [location.hash]);

  return (
    <LenisProvider>
      <div className="min-h-screen bg-neutral text-secondary">
        <SiteNavbar onSelectModule={setSelectedModule} />

        <main>
          <section className="cw-mosaic-hero border-b border-[#EDEDF0]">
            <div className="cw-frame px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
              <div className="max-w-4xl">
                <a
                  href="#x-factors"
                  className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#EDEDF0] bg-neutral px-3 py-1 text-[14px] font-medium text-secondary transition-colors hover:bg-[#F2F3F5]"
                >
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span>Workspace Platform v1.0 · Unified Multi-Tenant Suite</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#60646C]" />
                </a>

                <BlurText
                  as="h1"
                  text={HERO_HEADLINE}
                  trigger="load"
                  animateBy="words"
                  delay={40}
                  stepDuration={0.26}
                  blur={5}
                  distance={14}
                  className="font-heading text-[34px] font-bold leading-[1.02] tracking-[-1.8px] text-secondary sm:text-[64px] sm:leading-[65.28px] sm:tracking-[-2.88px]"
                />

                <p className="mt-4 max-w-[820px] font-body text-[17px] leading-[1.5] text-secondary sm:text-[20px] sm:leading-[30px]">
                  Real-time channels, leave and attendance workflows, Kanban CRM deals, and wiki
                  documentation, together in one place. Easy to set up, and shaped around how your
                  organization works.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link to="/sign-up">
                    <Button size="lg" className="h-12 w-full rounded-[8px] px-5 text-base font-semibold sm:w-auto">
                      Start free workspace
                    </Button>
                  </Link>
                  <a
                    href="#previews"
                    className="cw-btn-secondary inline-flex h-12 items-center justify-center rounded-[8px] px-5 text-base font-semibold transition-colors"
                  >
                    Explore live previews
                  </a>
                </div>
              </div>

              <div id="previews" className="scroll-mt-20 pt-10 sm:pt-12">
                <ProductShowcase activeTab={selectedModule} onTabChange={setSelectedModule} />
              </div>
            </div>
          </section>

          <ConsolidatedStackStrip />
          <div aria-hidden="true" className="cw-pixel-band" />

          <PurpleArchitectureBand />
          <div aria-hidden="true" className="cw-pixel-band" />

          <BlueSuitesBand onSelectModule={setSelectedModule} />
          <div aria-hidden="true" className="cw-pixel-band" />

          <EmeraldKbBand />
          <div aria-hidden="true" className="cw-pixel-band" />

          <AmberWalkthroughBand onSelectModule={setSelectedModule} />
          <div aria-hidden="true" className="cw-pixel-band" />

          <DepartmentPlaybooksBand onSelectModule={setSelectedModule} />
          <div aria-hidden="true" className="cw-pixel-band" />

          <PricingBand />
          <div aria-hidden="true" className="cw-pixel-band" />

          <GoldStackBand />
        </main>

        <SiteFooter onSelectModule={setSelectedModule} />

        <a
          href="#previews"
          className="fixed right-5 bottom-6 z-40 hidden h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-contrast shadow-[0_8px_24px_rgba(24,117,238,0.35)] transition-transform hover:scale-[1.02] sm:inline-flex"
        >
          <Sparkles className="h-4 w-4" />
          <span>Explore live workspace</span>
        </a>
      </div>
    </LenisProvider>
  );
}
