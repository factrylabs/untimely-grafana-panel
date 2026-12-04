import { expect, test } from '@grafana/plugin-e2e';
import type { Page } from '@playwright/test';

// The plot area's box on the page.
async function plotBox(page: Page) {
  const box = await page.locator('.u-over').boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

// Uses provisioning/dashboards/dashboards/untimely.json: a distance counter
// that resets twice, series A on the same timestamps and series B on its own
// timestamps with an offset of 7.
test.describe('untimely panel', () => {
  test.beforeEach(async ({ gotoDashboardPage, readProvisionedDashboard }) => {
    const dashboard = await readProvisionedDashboard({ fileName: 'dashboards/untimely.json' });
    await gotoDashboardPage(dashboard);
  });

  test('draws both series with a legend', async ({ page }) => {
    await expect(page.locator('.u-over')).toBeVisible();
    await expect(page.getByText('A', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('B', { exact: true }).first()).toBeVisible();
  });

  test('shows the raw x label and both values on hover', async ({ page }) => {
    const box = await plotBox(page);
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
    // Accuracy is 3, so the x label and both values carry three decimals.
    const tooltip = page.getByTestId('untimely-tooltip');
    await expect(tooltip).toContainText(/^\d+\.\d{3}/);
    await expect(tooltip).toContainText('A');
    await expect(tooltip).toContainText('B');
  });

  test('drag-select sets the time range from the selected points', async ({ page }) => {
    const box = await plotBox(page);
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.35, y, { steps: 10 });
    await page.mouse.up();
    // The points are one minute apart from 2025-12-01T00:00Z.
    await expect(page).toHaveURL(/from=(2025-12-01T00%3A|2025-12-01T00:|17645)/);
    await expect(page).not.toHaveURL(/from=2025-11-30T23/);
  });
});
