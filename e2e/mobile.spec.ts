import { expect, test } from '@playwright/test';
import { mockApi, signIn } from './helpers/api.ts';

// A typical phone: narrower than the md breakpoint, where the drawer takes over.
test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await mockApi(page);
  await signIn(page);
  await page.route('**/api/memegen/assets', (route) => route.fulfill({ json: { count: 0, assets: [] } }));
});

test('the sidebar is a drawer opened from the menu button', async ({ page }) => {
  await page.goto('/dashboard');
  const nav = page.getByRole('link', { name: 'History' });

  await expect(nav).not.toBeInViewport();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(nav).toBeInViewport();

  // Picking a page closes it.
  await nav.click();
  await expect(page).toHaveURL('/history');
  await expect(page.getByRole('link', { name: 'History' })).not.toBeInViewport();

  // So does the close button.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.getByRole('link', { name: 'History' })).not.toBeInViewport();
});

for (const path of ['/dashboard', '/chat', '/history', '/settings', '/profile', '/meme-generator', '/change-password']) {
  test(`${path} fits the phone screen without sideways scrolling`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    if (process.env.SCREENSHOT_DIR) {
      await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/${path.slice(1)}.png` });
    }
    // Every scroll container, not just the page: the app scrolls inside panels.
    const overflowing = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('body, body *')]
        .filter((el) => {
          const style = getComputedStyle(el);
          return (
            el.scrollWidth > el.clientWidth + 1 &&
            ['auto', 'scroll', 'visible'].includes(style.overflowX) &&
            el.getBoundingClientRect().right > window.innerWidth + 1
          );
        })
        .map((el) => `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120))
    );
    expect(overflowing).toEqual([]);
  });
}
