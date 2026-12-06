import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { LandingPage } from './landing-page';
import { PrivacyPolicyPage, TermsOfServicePage } from './legal-pages';

afterEach(() => {
  cleanup();
});

describe('Landing & Legal pages', () => {
  it('renders Chatwoot-aligned Swiss rails landing page, real dashboard tabs, interactive bands, navbar & footer', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', {
        name: /Chat, HR Portal, CRM Pipeline & Docs in One Workspace/i,
      }),
    ).toBeInTheDocument();

    const initialImg = screen.getByRole('img', {
      name: /TeamForge real Executive Dashboard/i,
    });
    expect(initialImg).toHaveAttribute('src', '/previews/dashboard.png');

    fireEvent.click(screen.getByRole('tab', { name: 'CRM Pipeline' }));
    expect(
      screen.getByRole('img', { name: /TeamForge real CRM Leads Pipeline Kanban board/i }),
    ).toHaveAttribute('src', '/previews/leads.png');

    fireEvent.click(screen.getByRole('tab', { name: 'Knowledge Base' }));
    expect(
      screen.getAllByRole('img', { name: /TeamForge real Knowledge Base editor/i })[0],
    ).toHaveAttribute('src', '/previews/kb.png');

    fireEvent.click(screen.getByRole('button', { name: /^Product$/i }));
    const megaMenu = screen.getByRole('menu', { name: /Workspace modules menu/i });
    fireEvent.click(within(megaMenu).getByRole('menuitem', { name: /HR Portal/i }));
    expect(screen.getByRole('img', { name: /TeamForge real HR Portal/i })).toHaveAttribute(
      'src',
      '/previews/hr.png',
    );

    // Purple Architecture Band + Embedded Archify Flowchart
    expect(
      screen.getByRole('heading', {
        name: /Built around tenant isolation, not bolted-on plugins/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByTitle(/TeamForge Multi-Tenant Architecture Flowchart/i),
    ).toHaveAttribute('src', '/diagrams/teamforge-architecture.html?theme=light&embed=1');
    expect(screen.getByRole('link', { name: /Open Fullscreen Flowchart/i })).toHaveAttribute(
      'href',
      '/diagrams/teamforge-architecture.html?theme=light',
    );

    // Blue Suites Band interactive REST API toggle
    expect(
      screen.getByRole('heading', { name: /Keep every workflow in one shared place/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /04\s*Typed API contracts/i }));
    expect(screen.getByText(/POST \/api\/v1\/leads/i)).toBeInTheDocument();

    // Emerald KB, Amber How-to-Use, Department Playbooks, Pricing & Gold Stack
    expect(
      screen.getByRole('heading', { name: /The clearest SOP is the one everyone can find\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Up and running across every team in under 10 minutes/i,
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /03\s*Sales & GTM/i }));
    expect(
      screen.getByRole('heading', { name: /Revenue & Pipeline Execution/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Simple Per-Workspace Pricing')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Run all 5 modules on one predictable bill/i }),
    ).toBeInTheDocument();

    // Baseten-inspired High-Contrast Dark Footer
    expect(screen.getByText('PRODUCTS')).toBeInTheDocument();
    expect(screen.getByText('RESOURCES')).toBeInTheDocument();
    expect(screen.getByText('LEGAL')).toBeInTheDocument();
    expect(screen.getByText('DEVELOPER')).toBeInTheDocument();
    expect(screen.getByText(/All systems normal/i)).toBeInTheDocument();
    expect(screen.getByLabelText('TeamForge')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute(
      'href',
      '/terms',
    );
  });

  it('renders PrivacyPolicyPage and TermsOfServicePage cleanly with shared navigation & footer', () => {
    render(
      <MemoryRouter>
        <PrivacyPolicyPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();

    cleanup();

    render(
      <MemoryRouter>
        <TermsOfServicePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeInTheDocument();
  });
});
