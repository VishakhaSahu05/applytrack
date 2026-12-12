import { expect, test } from '@playwright/test';
import { DEMO, logIn, uniqueEmail } from './helpers.js';

test('new user: register, add, update, find and delete an application', async ({ page }) => {
  // Register
  await page.goto('/register');
  await page.getByLabel('Name').fill('Riya Sharma');
  await page.getByLabel('Email').fill(uniqueEmail());
  await page.getByLabel('Password', { exact: true }).fill('Password123');
  await page.getByLabel('Confirm password').fill('Password123');
  await page.getByRole('button', { name: 'Create account' }).click();

  // Empty dashboard guides the user to the first action
  await expect(page.getByRole('heading', { name: 'Hi, Riya' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No applications yet' })).toBeVisible();
  await page.getByRole('link', { name: 'Add your first application' }).click();

  // Client-side validation blocks an empty submit
  await page.getByRole('button', { name: 'Save application' }).click();
  await expect(page.getByText('Company is required')).toBeVisible();

  // Create
  await page.getByLabel(/Company/).fill('Initech');
  await page.getByLabel(/Position/).fill('MERN Developer');
  await page.getByLabel('Status').selectOption('applied');
  await page.getByLabel('Location').fill('Remote');
  await page.getByLabel('Job posting URL').fill('https://example.com/jobs/42');
  await page.getByRole('button', { name: 'Save application' }).click();

  // Detail page with initial history
  await expect(page.getByRole('heading', { name: 'MERN Developer' })).toBeVisible();
  const history = page.getByRole('region', { name: 'Status history' }).getByRole('listitem');
  await expect(history).toHaveCount(1);

  // Move it forward in the pipeline: a new history entry appears
  await page.getByLabel('Change status').selectOption('interviewing');
  await expect(page.getByText('Status changed to Interviewing')).toBeVisible();
  await expect(history).toHaveCount(2);
  await expect(history.first()).toContainText('Interviewing');

  // Edit a field
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Notes').fill('Technical interview on Monday.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Technical interview on Monday.')).toBeVisible();

  // Find it from the list via search (persisted in the URL)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Applications' })
    .click();
  await page.getByLabel('Search applications').fill('inite');
  await expect(page).toHaveURL(/search=inite/);
  await expect(page.getByRole('link', { name: 'Initech' })).toBeVisible();

  // Delete with confirmation
  await page.getByRole('button', { name: 'Delete' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Initech');
  await dialog.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No matching applications')).toBeVisible();
});

test('demo user: dashboard numbers match the list filters', async ({ page }) => {
  await logIn(page);

  await expect(page.getByRole('heading', { name: 'Hi, Demo' })).toBeVisible();
  const pipeline = page.getByRole('region', { name: 'Pipeline' });
  await expect(pipeline.getByRole('list', { name: 'Applications by status' })).toBeVisible();

  // The legend count for "Applied" equals the number of rows when filtering by Applied.
  const appliedLegend = pipeline.getByRole('link', { name: /Applied/ });
  const appliedCount = Number(await appliedLegend.locator('.pipeline__legend-count').textContent());
  await appliedLegend.click();

  await expect(page).toHaveURL(/status=applied/);
  await expect(page.getByLabel('Filter by status')).toHaveValue('applied');
  await expect(page.locator('tbody tr')).toHaveCount(appliedCount);
});

test('protected pages redirect to login and back', async ({ page }) => {
  await page.goto('/applications?status=offer');
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Email').fill(DEMO.email);
  await page.getByLabel('Password').fill(DEMO.password);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/applications/);
  await expect(page.getByRole('heading', { name: 'Applications' })).toBeVisible();
});

test('wrong password shows a clear error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(DEMO.email);
  await page.getByLabel('Password').fill('not-the-password1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).toHaveText(/Invalid email or password/);
});

test('unknown application id shows a not-found page', async ({ page }) => {
  await logIn(page);
  await page.goto('/applications/000000000000000000000000');
  await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();
});
