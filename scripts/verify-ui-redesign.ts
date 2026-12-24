import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = (process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const SHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots');

async function checkNoHScroll(page: any, label: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    scrollWidth <= innerWidth + 1,
    `Horizontal overflow on ${label}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
  );
}

async function main() {
  mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    // 1. Mobile 380x844 full verification + Judge Mode + CartSheet order flow + screenshots
    {
      const ctx = await browser.newContext({ viewport: { width: 380, height: 844 } });
      const page = await ctx.newPage();

      // Home mobile
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await checkNoHScroll(page, 'home-mobile');
      await page.screenshot({ path: path.join(SHOT_DIR, 'home-mobile.png'), fullPage: false });

      // PWA manifest + safe SW check
      const manifestRes = await page.request.get(`${BASE_URL}/manifest.webmanifest`);
      assert.equal(manifestRes.status(), 200, 'manifest.webmanifest must return 200');
      const manifest = await manifestRes.json();
      assert.equal(manifest.display, 'standalone', 'manifest must be standalone');

      const swRes = await page.request.get(`${BASE_URL}/sw.js`);
      assert.equal(swRes.status(), 200, 'sw.js must return 200');
      const swText = await swRes.text();
      assert.ok(swText.includes('STATIC_ALLOWLIST'), 'sw.js must use strict static allowlist');

      // Judge Mode button creates fresh isolated account -> /genie?judge=1
      await page.getByRole('button', { name: /Launch Judge Mode/i }).click();
      await page.waitForURL(/\/genie\?judge=1/, { timeout: 20_000 });
      await page.getByRole('heading', { name: 'Genie Order Desk' }).waitFor({ timeout: 20_000 });
      await page.getByText(/Judge Mode · Guided 90s Walkthrough/i).waitFor({ timeout: 10_000 });
      await checkNoHScroll(page, 'genie-mobile');
      await page.screenshot({ path: path.join(SHOT_DIR, 'genie-mobile.png'), fullPage: false });

      // Explore mobile
      await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' });
      await page.getByRole('link', { name: /OPEN/i }).first().waitFor({ timeout: 15_000 });
      await checkNoHScroll(page, 'explore-mobile');
      await page.screenshot({ path: path.join(SHOT_DIR, 'explore-mobile.png'), fullPage: false });

      // Group mobile
      await page.goto(`${BASE_URL}/group`, { waitUntil: 'networkidle' });
      await checkNoHScroll(page, 'group-mobile');
      await page.screenshot({ path: path.join(SHOT_DIR, 'group-mobile.png'), fullPage: false });

      // Full mobile order via Restaurant -> + Add -> CartSheet -> Preview -> Hold to Stamp -> /orders
      await page.goto(`${BASE_URL}/restaurants/R001`, { waitUntil: 'networkidle' });
      const addBtn = page.getByRole('button', { name: '+ Add' }).first();
      await addBtn.waitFor({ timeout: 15_000 });
      await addBtn.click();

      const openTicketBtn = page.getByRole('button', { name: /Open Ticket/i });
      await openTicketBtn.waitFor({ timeout: 15_000 });
      await openTicketBtn.click();

      await page.getByText(/Demo order, no payment/i).first().waitFor({ timeout: 10_000 });
      await page.getByRole('button', { name: /Preview Demo Order/i }).click();

      const stampBtn = page.getByRole('button', { name: /Hold to Stamp Demo Order/i });
      await stampBtn.waitFor({ timeout: 15_000 });
      // Keyboard accessible hold/stamp using assistive Enter click
      await stampBtn.focus();
      await page.keyboard.down('Enter');
      await page.waitForTimeout(700);
      await page.keyboard.up('Enter');

      await page.getByText(/STAMPED · PLACED/i).waitFor({ timeout: 15_000 });
      await page.getByRole('link', { name: /Track Live Order/i }).click();
      await page.waitForURL(/\/orders/, { timeout: 15_000 });
      await page.getByText(/PLACED|ACCEPTED|PREPARING|OUT_FOR_DELIVERY|DELIVERED/i).first().waitFor({ timeout: 15_000 });
      await checkNoHScroll(page, 'orders-mobile');
      await page.screenshot({ path: path.join(SHOT_DIR, 'orders-mobile.png'), fullPage: false });

      console.log('PASS: Mobile 380x844 full Judge Mode + CartSheet order + live /orders + 5 screenshots + zero h-scroll!');
      await ctx.close();
    }

    // 2. Desktop 1280x800 screenshots + no horizontal overflow
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();

      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await checkNoHScroll(page, 'home-desktop');
      await page.screenshot({ path: path.join(SHOT_DIR, 'home-desktop.png'), fullPage: false });

      await page.getByRole('button', { name: /Launch Judge Mode/i }).click();
      await page.waitForURL(/\/genie\?judge=1/, { timeout: 20_000 });
      await page.getByRole('heading', { name: 'Genie Order Desk' }).waitFor({ timeout: 20_000 });
      await checkNoHScroll(page, 'genie-desktop');
      await page.screenshot({ path: path.join(SHOT_DIR, 'genie-desktop.png'), fullPage: false });

      await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' });
      await page.getByRole('link', { name: /OPEN/i }).first().waitFor({ timeout: 15_000 });
      await checkNoHScroll(page, 'explore-desktop');
      await page.screenshot({ path: path.join(SHOT_DIR, 'explore-desktop.png'), fullPage: false });

      await page.goto(`${BASE_URL}/group`, { waitUntil: 'networkidle' });
      await checkNoHScroll(page, 'group-desktop');
      await page.screenshot({ path: path.join(SHOT_DIR, 'group-desktop.png'), fullPage: false });

      await page.goto(`${BASE_URL}/orders`, { waitUntil: 'networkidle' });
      await page.getByText(/No tickets|PLACED|ACCEPTED|PREPARING|OUT_FOR_DELIVERY|DELIVERED/i).first().waitFor({ timeout: 15_000 });
      await checkNoHScroll(page, 'orders-desktop');
      await page.screenshot({ path: path.join(SHOT_DIR, 'orders-desktop.png'), fullPage: false });

      console.log('PASS: Desktop 1280x800 all 5 pages + screenshots + zero h-scroll!');
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('UI REDESIGN VERIFICATION FAILED:', err);
  process.exit(1);
});
