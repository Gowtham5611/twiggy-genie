import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const BASE_URL = (process.env.PLAYWRIGHT_BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app').replace(
  /\/+$/,
  '',
);

async function main() {
  const browser = await chromium.launch({ headless: true });
  // Fresh incognito context: zero cookies, zero localStorage, zero cache.
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log(`Opening clean incognito browser at ${BASE_URL}/login ...`);
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

    await page.locator('input[type="email"]').fill('demo@twiggy-eval.example');
    await page.locator('input[type="password"]').fill('DemoPass#2026');
    await page.locator('button[type="submit"]').click();

    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 20_000 });
    const afterLoginUrl = page.url();
    console.log('Redirected after login to:', afterLoginUrl);

    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'networkidle' });
    const body = await page.textContent('body');
    assert.ok(body, 'Profile page body missing');
    assert.ok(/demo@twiggy-eval\.example/i.test(body), 'Demo email missing on /profile');
    assert.ok(/Bengaluru/i.test(body), 'Bengaluru missing on /profile');
    assert.ok(/veg/i.test(body), 'veg diet missing on /profile');
    assert.ok(/peanut/i.test(body), 'peanut allergen missing on /profile');

    console.log('PASS: Clean incognito Playwright login verified on /profile (demo@twiggy-eval.example, Bengaluru, veg, peanut).');
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch((err) => {
  console.error('DEMO LOGIN PLAYWRIGHT CHECK FAILED:', err);
  process.exit(1);
});
