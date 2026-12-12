import { expect, test } from '@playwright/test';
import { logIn } from './helpers.js';

const OUT = 'docs/screenshots';

test.use({ viewport: { width: 1280, height: 800 } });

test('capture README screenshots', async ({ page }) => {
  await page.goto('/login');
  await page.screenshot({ path: `${OUT}/login.png` });

  await logIn(page);
  await expect(page.getByRole('region', { name: 'Pipeline' })).toBeVisible();
  await page.screenshot({ path: `${OUT}/dashboard.png`, fullPage: true });

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Applications' })
    .click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await page.screenshot({ path: `${OUT}/applications.png`, fullPage: true });

  await page.getByLabel('Search applications').fill('Northwind');
  await page.getByRole('link', { name: 'Northwind Labs' }).click();
  await expect(page.getByRole('region', { name: 'Status history' })).toBeVisible();
  await page.screenshot({ path: `${OUT}/application-detail.png`, fullPage: true });

  await page.goto('/applications/new');
  await page.getByLabel('Job posting URL').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save application' }).click();
  await expect(page.getByText('Company is required')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/form-validation.png`, fullPage: true });

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Pipeline' })).toBeVisible();
  await page.screenshot({ path: `${OUT}/dashboard-dark.png`, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/applications');
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await page.screenshot({ path: `${OUT}/mobile-applications.png` });
});
