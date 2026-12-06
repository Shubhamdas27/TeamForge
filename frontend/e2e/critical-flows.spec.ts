import { expect, test } from '@playwright/test';

test.describe('TeamForge critical browser flows', () => {
  test('redirects unauthenticated routes to /sign-in and shows live API health status', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => {
      errors.push(err.message);
    });

    await page.route('**/api/v1/health', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptimeSeconds: 120,
            services: {
              database: 'connected',
              redis: 'connected',
            },
          },
        }),
      });
    });

    await page.goto('/settings/billing', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/sign-in/, { timeout: 30000 });
    await expect(page.getByRole('heading', { name: 'TeamForge' })).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(/API ok \(DB: connected\)/i)).toBeVisible({ timeout: 15000 });

    await page.goto('/pricing', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/sign-in/, { timeout: 15000 });

    expect(errors).toEqual([]);
  });

  test('enforces bright white light mode across public landing and auth routes even when workspace prefers dark', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'teamforge-ui-state',
        JSON.stringify({ state: { theme: 'dark', sidebarCollapsed: false, hasCompletedTour: false }, version: 0 }),
      );
    });
    await page.route('**/api/v1/health', async (route) => {
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const html = page.locator('html');
    await expect(html).toHaveClass(/light/);
    await expect(html).not.toHaveClass(/dark/);

    await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
    await expect(html).toHaveClass(/light/);
    await expect(html).not.toHaveClass(/dark/);
  });

  test('renders mobile responsive viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.route('**/api/v1/health', async (route) => {
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', {
        name: /Chat, HR Portal, CRM Pipeline & Docs in One Workspace/i,
      }),
    ).toBeVisible({ timeout: 20000 });
    const landingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(landingOverflow).toBe(false);

    await page.goto('/sign-up');
    await expect(page).toHaveURL(/\/sign-up/);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('renders public landing page real dashboard showcase, X-Factors, How-to-Use, pricing, and legal pages', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => {
      errors.push(err.message);
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByRole('heading', {
        name: /Chat, HR Portal, CRM Pipeline & Docs in One Workspace/i,
      }),
    ).toBeVisible({ timeout: 20000 });

    const dashPreview = page.getByRole('img', { name: /TeamForge real Executive Dashboard/i });
    await expect(dashPreview).toBeVisible();
    await expect(dashPreview).toHaveJSProperty('complete', true);
    const dashWidth = await dashPreview.evaluate((img) => (img as HTMLImageElement).naturalWidth);
    expect(dashWidth).toBeGreaterThan(0);

    await page.getByRole('tab', { name: 'HR Portal' }).click();
    const hrPreview = page.getByRole('img', { name: /TeamForge real HR Portal/i });
    await expect(hrPreview).toBeVisible();
    const hrWidth = await hrPreview.evaluate((img) => (img as HTMLImageElement).naturalWidth);
    expect(hrWidth).toBeGreaterThan(0);

    await expect(
      page.getByRole('heading', { name: /Built around tenant isolation, not bolted-on plugins/i }),
    ).toBeVisible();
    await expect(
      page.locator('iframe[title="TeamForge Multi-Tenant Architecture Flowchart"]'),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Keep every workflow in one shared place/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /Up and running across every team in under 10 minutes/i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/All systems normal/i)).toBeVisible();
    await expect(page.getByText('PRODUCTS', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Privacy Policy' }).click();
    await expect(page).toHaveURL(/\/privacy/);
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();

    await page.goto('/terms', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Terms of Service' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
