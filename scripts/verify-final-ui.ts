import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app';
const OUT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');

async function setTheme(page: import('@playwright/test').Page, mode: 'light' | 'dark') {
  await page.evaluate((m) => {
    localStorage.setItem('twiggy_theme', m);
    document.documentElement.setAttribute('data-theme', m);
  }, mode);
  await page.waitForTimeout(200);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const report: Record<string, unknown> = { base_url: BASE_URL };

  try {
    // --- DESKTOP (1280x800) ---
    const dCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const dPage = await dCtx.newPage();

    await dPage.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await dPage.getByPlaceholder(/Search dishes/i).waitFor({ state: 'visible', timeout: 20_000 });
    await setTheme(dPage, 'light');
    await dPage.screenshot({ path: path.join(OUT_DIR, 'final-home-light-desktop.png') });
    await setTheme(dPage, 'dark');
    await dPage.screenshot({ path: path.join(OUT_DIR, 'final-home-dark-desktop.png') });

    // Verify Home search routes to /explore?query=Dosa
    await dPage.getByPlaceholder(/Search dishes/i).fill('Dosa');
    await dPage.getByRole('button', { name: /Search Menus/i }).click();
    await dPage.waitForURL('**/explore?query=Dosa', { timeout: 15_000 });
    report.home_search_routes_to_explore = true;

    // Judge Mode -> Genie Light desktop + Quick Mode test
    await dPage.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await setTheme(dPage, 'light');
    await dPage.getByRole('button', { name: /Launch Judge Mode/i }).click();
    await dPage.waitForURL('**/genie**', { timeout: 20_000 });
    await dPage.getByRole('button', { name: /Quick \(no AI\)/i }).waitFor({ state: 'visible', timeout: 15_000 });
    await dPage.getByRole('button', { name: /Quick \(no AI\)/i }).click();
    await dPage.locator('form input').fill('Something spicy under 300 in 30 minutes, no peanuts');
    await dPage.getByRole('button', { name: 'Send' }).click();
    await dPage.getByText(/Quick Mode/i).nth(1).waitFor({ state: 'visible', timeout: 25_000 });
    await dPage.waitForTimeout(400);
    await dPage.screenshot({ path: path.join(OUT_DIR, 'final-genie-light-desktop.png') });
    report.desktop_quick_mode_ok = true;
    await dCtx.close();

    // --- MOBILE (380x844) ---
    const mCtx = await browser.newContext({ viewport: { width: 380, height: 844 }, hasTouch: true });
    const mPage = await mCtx.newPage();

    await mPage.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await mPage.getByPlaceholder(/Search dishes/i).waitFor({ state: 'visible', timeout: 20_000 });

    await setTheme(mPage, 'light');
    const hLight = await mPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'final-home-light-mobile.png') });

    await setTheme(mPage, 'dark');
    const hDark = await mPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'final-home-dark-mobile.png') });

    await mPage.getByRole('button', { name: /Launch Judge Mode/i }).click();
    await mPage.waitForURL('**/genie**', { timeout: 20_000 });
    await mPage.getByRole('button', { name: /Quick \(no AI\)/i }).waitFor({ state: 'visible', timeout: 15_000 });
    await setTheme(mPage, 'dark');
    const gDark = await mPage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'final-genie-dark-mobile.png') });

    report.mobile_380_no_hscroll = { home_light: hLight, home_dark: hDark, genie_dark: gDark };
    await mCtx.close();

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error('FINAL UI VERIFY FAILED:', e);
  process.exit(1);
});
