import { expect, test, type Page } from '@playwright/test';
import { mockApi, signIn } from './helpers/api.ts';

// A 1x1 PNG, so <img> tiles and the result load without touching the network.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const assets = {
  count: 2,
  assets: [
    { asset_id: 'img-001', kind: 'image', url: 'https://cdn.test/img-001.png', tags: {} },
    { asset_id: 'img-002', kind: 'image', url: 'https://cdn.test/img-002.png', tags: {} },
  ],
};

/** Mocks the meme API; nothing reaches memeapi.soakingarri.com. */
const mockMemeApi = async (page: Page, statuses: string[]) => {
  await page.route('**/api/memegen/**', (route) =>
    route.fulfill({ status: 404, json: { detail: `Not mocked: ${route.request().url()}` } })
  );
  await page.route('https://cdn.test/**', (route) => route.fulfill({ body: PNG, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }));
  // The finished file is served as a download, as the real signed link is
  await page.route('https://cdn.test/meme-1.png', (route) =>
    route.fulfill({
      body: PNG,
      contentType: 'image/png',
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Disposition': 'attachment; filename="soakingarri-meme-meme-1.png"',
      },
    })
  );
  await page.route('**/api/memegen/assets', (route) => route.fulfill({ json: assets }));
  await page.route('**/api/memegen/memes', (route) =>
    route.fulfill({ status: 202, json: { id: 'meme-1', status: 'queued', status_url: '/memes/meme-1' } })
  );
  let poll = 0;
  await page.route('**/api/memegen/memes/meme-1', (route) => {
    const status = statuses[Math.min(poll++, statuses.length - 1)];
    route.fulfill({
      json: {
        id: 'meme-1',
        asset_id: 'img-001',
        text: 'When garri soaks',
        position: 'top',
        status,
        error: status === 'failed' ? 'Font missing' : null,
        ...(status === 'done'
          ? { output_url: 'https://cdn.test/meme-1.png', view_url: 'https://cdn.test/meme-1.png' }
          : {}),
      },
    });
  });
};

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await signIn(page);
});

test('the MemeGenerator pill opens the meme page', async ({ page }) => {
  await mockMemeApi(page, ['done']);
  await page.goto('/dashboard');
  await page.getByRole('button', { name: 'MemeGenerator' }).click();

  await expect(page).toHaveURL('/meme-generator');
  await expect(page.getByRole('heading', { name: 'MemeGenerator' })).toBeVisible();
});

test('makes a meme, showing the bowl while it renders', async ({ page }) => {
  await mockMemeApi(page, ['queued', 'rendering', 'done']);
  await page.goto('/meme-generator');

  const generate = page.getByRole('button', { name: 'Generate meme' });
  await expect(generate).toBeDisabled();

  await page.getByRole('button', { name: 'img-001' }).click();
  await page.getByLabel('2. Write your caption').fill('When garri soaks');
  await page.getByRole('group', { name: 'Caption position' }).getByRole('button', { name: 'top' }).click();

  const create = page.waitForRequest((r) => r.url().endsWith('/api/memegen/memes') && r.method() === 'POST');
  await generate.click();

  expect((await create).postDataJSON()).toEqual({
    asset_id: 'img-001',
    text: 'When garri soaks',
    position: 'top',
  });
  await expect(page.getByRole('status')).toContainText('Making your meme');

  await expect(page.getByRole('img', { name: 'Meme: When garri soaks' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('link', { name: 'Open full size' })).toHaveAttribute(
    'href',
    'https://cdn.test/meme-1.png'
  );

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('soakingarri-meme-meme-1.png');

  await page.getByRole('button', { name: 'Make another' }).click();
  await expect(page.getByRole('img', { name: 'Meme: When garri soaks' })).toBeHidden();
});

test('shows the reason when a render fails', async ({ page }) => {
  await mockMemeApi(page, ['failed']);
  await page.goto('/meme-generator');

  await page.getByRole('button', { name: 'img-001' }).click();
  await page.getByLabel('2. Write your caption').fill('Oops');
  await page.getByRole('button', { name: 'Generate meme' }).click();

  await expect(page.getByRole('alert')).toHaveText('Font missing');
  await expect(page.getByRole('button', { name: 'Generate meme' })).toBeEnabled();
});

test('explains a refused sign-in instead of logging the user out', async ({ page }) => {
  await mockMemeApi(page, ['done']);
  await page.route('**/api/memegen/assets', (route) =>
    route.fulfill({ status: 401, json: { detail: 'Missing sign-in' } })
  );
  await page.goto('/meme-generator');

  await expect(page.getByText(/didn't accept your sign-in/)).toBeVisible();
  await expect(page).toHaveURL('/meme-generator');
});

test('saves the meme as a download even when scripts cannot fetch the file', async ({ page }) => {
  await mockMemeApi(page, ['done']);
  // Like the real bucket: it has no CORS rules, so a script's fetch is refused.
  // The Download link is a normal navigation, which the browser saves as a file.
  await page.route('https://cdn.test/meme-1.png', (route) =>
    route.request().resourceType() === 'fetch'
      ? route.abort('accessdenied')
      : route.fulfill({
          body: PNG,
          contentType: 'image/png',
          headers: { 'Content-Disposition': 'attachment; filename="soakingarri-meme-meme-1.png"' },
        })
  );
  await page.goto('/meme-generator');

  await page.getByRole('button', { name: 'img-001' }).click();
  await page.getByLabel('2. Write your caption').fill('When garri soaks');
  await page.getByRole('button', { name: 'Generate meme' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click({ timeout: 15_000 });
  expect((await download).suggestedFilename()).toBe('soakingarri-meme-meme-1.png');
});

test('keeps soaking with moving dots while a slow render is still going', async ({ page }) => {
  await mockMemeApi(page, ['queued']);
  await page.goto('/meme-generator');

  await page.getByRole('button', { name: 'img-001' }).click();
  await page.getByLabel('2. Write your caption').fill('Slow one');
  await page.getByRole('button', { name: 'Generate meme' }).click();

  const status = page.getByRole('status');
  await expect(status).toContainText('Letting it soak', { timeout: 10_000 });
  await expect(status).toContainText(/Soaking\.{1,3}/, { timeout: 5_000 });
  // The dots move: two different lengths show up while it waits.
  const seen = new Set<string>();
  await expect(async () => {
    seen.add((await status.textContent())?.match(/Soaking(\.+)/)?.[1] ?? '');
    expect(seen.size).toBeGreaterThan(1);
  }).toPass({ timeout: 3_000 });
});
