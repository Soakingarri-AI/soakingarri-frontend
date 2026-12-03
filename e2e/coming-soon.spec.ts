import { expect, test } from '@playwright/test';
import { mockApi, signIn } from './helpers/api.ts';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await signIn(page);
});

for (const { link, path } of [
  { link: 'Discoveries', path: '/discoveries' },
  { link: 'Saved Files', path: '/saved' },
]) {
  test(`${link} in the sidebar opens a coming soon page`, async ({ page }) => {
    await page.goto('/dashboard');
    await page.getByRole('link', { name: link }).click();

    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { name: /coming\s*soon/i })).toBeVisible();

    await page.getByRole('button', { name: 'Back to dashboard' }).click();
    await expect(page).toHaveURL('/dashboard');
  });
}

test('unfinished buttons open a coming soon dialog that can be closed', async ({ page }) => {
  await page.goto('/dashboard');
  const dialog = page.getByRole('dialog');

  await page.getByRole('button', { name: 'Factorizer' }).click();
  await expect(dialog).toContainText('Factorizer');
  await dialog.getByRole('button', { name: 'Got it' }).click();
  await expect(dialog).toBeHidden();

  // Opens again, and Escape closes it too.
  await page.getByRole('button', { name: 'Voice input' }).click();
  await expect(dialog).toContainText('Voice input');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
