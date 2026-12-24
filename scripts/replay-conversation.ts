import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app';
const OUT_DIR = path.resolve(process.cwd(), 'docs', 'screenshots');

const RAW_ID_RE = /\b(?:D\d{4}|R\d{3})\b/;

async function waitForReplyDone(page: import('@playwright/test').Page, prevCount: number, timeoutMs = 65_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const hasLoader = await page.locator('[role="status"]').isVisible().catch(() => false);
    const inputEnabled = await page.locator('form input').isEnabled().catch(() => false);
    const errorBanner = page.locator('section div.text-\\[var\\(--chilli\\)\\]').last();
    const msgNodes = page.locator('section div.max-w-\\[90\\%\\]');
    const msgCount = await msgNodes.count();

    if (inputEnabled && !hasLoader && Date.now() - start > 1200) {
      if (msgCount >= prevCount + 2) {
        const lastText = (await msgNodes.last().innerText()).trim();
        if (lastText && lastText !== '…') return lastText;
      }
      if (await errorBanner.isVisible().catch(() => false)) {
        const errText = (await errorBanner.innerText()).trim();
        if (errText && !/Judge Mode/i.test(errText)) {
          return `[ERROR_BANNER] ${errText}`;
        }
      }
    }
    await page.waitForTimeout(400);
  }
  const snap = await page.locator('section').innerText().catch(() => '');
  throw new Error(`Timed out waiting for Genie reply after ${timeoutMs}ms. Last UI:\n${snap.slice(-500)}`);
}

async function runReplay() {
  const browser = await chromium.launch({ headless: true });
  const report: Record<string, unknown> = { base_url: BASE_URL };

  try {
    // --- DESKTOP (1280x800) ---
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktopCtx.newPage();

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await page.getByRole('button', { name: /Launch Judge Mode/i }).waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT_DIR, 'replay-home-desktop.png'), fullPage: false });

    await page.getByRole('button', { name: /Launch Judge Mode/i }).click();
    await page.waitForURL('**/genie**', { timeout: 20_000 });
    await page.getByText('Genie Order Desk').waitFor({ state: 'visible', timeout: 15_000 });

    const desktopBadge = await page.getByTestId('header-user-badge').innerText();
    const msg1 = 'Something spicy under 300 in 30 minutes, no peanuts';
    const before1 = await page.locator('section div.max-w-\\[90\\%\\]').count();
    await page.locator('form input').fill(msg1);
    await page.getByRole('button', { name: 'Send' }).click();

    // Try capturing WokLoader3D while streaming
    let loaderSeenDesktop = false;
    try {
      await page.locator('[role="status"]').waitFor({ state: 'visible', timeout: 5_000 });
      loaderSeenDesktop = true;
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT_DIR, 'replay-loader-desktop.png'), fullPage: false });
    } catch {
      loaderSeenDesktop = false;
    }

    const reply1 = await waitForReplyDone(page, before1, 65_000);
    await page.waitForTimeout(300);
    const traceText1 = await page.locator('section').innerText();
    const hasSearchTool = traceText1.includes('search_restaurants');
    const askedCuisine = /which cuisine|what cuisine|what type of food/i.test(reply1);
    const rawIds1 = RAW_ID_RE.test(reply1);
    const desktopScrollOk = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    const guardText1 = await page.locator('section').innerText();
    const showsMaxEtaGuard = guardText1.includes('max 30m');
    await page.screenshot({ path: path.join(OUT_DIR, 'replay-desktop.png'), fullPage: false });

    // Turn 2: test "ok order it" (or clicking one-tap conflict button if visible)
    let turn2Action = 'sent_ok_order_it';
    let reply2 = '';
    const before2 = await page.locator('section div.max-w-\\[90\\%\\]').count();
    const ignoreTimeBtn = page.getByRole('button', { name: /Ignore time & order it/i }).first();
    if (await ignoreTimeBtn.isVisible().catch(() => false)) {
      turn2Action = 'clicked_ignore_time';
      await ignoreTimeBtn.click();
    } else {
      await page.locator('form input').fill('ok order it');
      await page.getByRole('button', { name: 'Send' }).click();
    }
    reply2 = await waitForReplyDone(page, before2, 65_000);
    await page.waitForTimeout(300);

    // If Turn 2 hit ETA/budget limit, click or send "forget the time"
    let turn3Action = 'none';
    let reply3 = '';
    const ignoreTimeBtn2 = page.getByRole('button', { name: /Ignore time & order it/i }).first();
    if (await ignoreTimeBtn2.isVisible().catch(() => false)) {
      const before3 = await page.locator('section div.max-w-\\[90\\%\\]').count();
      turn3Action = 'clicked_ignore_time_turn3';
      await ignoreTimeBtn2.click();
      reply3 = await waitForReplyDone(page, before3, 65_000);
      await page.waitForTimeout(300);
    }

    const hasStampBtn = await page
      .getByRole('button', { name: /Hold to (Stamp Order|Acknowledge)/i })
      .isVisible()
      .catch(() => false);
    await page.screenshot({ path: path.join(OUT_DIR, 'replay-turn2-desktop.png'), fullPage: false });

    report.desktop = {
      header_badge: desktopBadge,
      loader_seen: loaderSeenDesktop,
      searched_immediately: hasSearchTool,
      asked_cuisine: askedCuisine,
      raw_ids_in_reply1: rawIds1,
      raw_ids_in_reply2: RAW_ID_RE.test(reply2),
      shows_max_eta_guard: showsMaxEtaGuard,
      turn2_action: turn2Action,
      turn3_action: turn3Action,
      stamp_button_visible: hasStampBtn,
      no_horizontal_scroll: desktopScrollOk,
      reply1_preview: reply1.slice(0, 260),
      reply2_preview: reply2.slice(0, 260),
      reply3_preview: reply3 ? reply3.slice(0, 260) : null,
    };
    await desktopCtx.close();

    // --- MOBILE (380x844) ---
    const mobileCtx = await browser.newContext({
      viewport: { width: 380, height: 844 },
      hasTouch: true,
    });
    const mPage = await mobileCtx.newPage();

    await mPage.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await mPage.getByRole('button', { name: /Launch Judge Mode/i }).waitFor({ state: 'visible', timeout: 20_000 });
    await mPage.waitForTimeout(800);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'replay-home-mobile.png'), fullPage: false });

    await mPage.getByRole('button', { name: /Launch Judge Mode/i }).click();
    await mPage.waitForURL('**/genie**', { timeout: 20_000 });
    await mPage.getByText('Genie Order Desk').waitFor({ state: 'visible', timeout: 15_000 });

    const mobileBadge = await mPage.getByTestId('header-user-badge-mobile').innerText();
    const mBefore = await mPage.locator('section div.max-w-\\[90\\%\\]').count();
    await mPage.locator('form input').fill(msg1);
    await mPage.getByRole('button', { name: 'Send' }).click();

    let loaderSeenMobile = false;
    try {
      await mPage.locator('[role="status"]').waitFor({ state: 'visible', timeout: 5_000 });
      loaderSeenMobile = true;
      await mPage.waitForTimeout(250);
      await mPage.screenshot({ path: path.join(OUT_DIR, 'replay-loader-mobile.png'), fullPage: false });
    } catch {
      loaderSeenMobile = false;
    }

    const mReply1 = await waitForReplyDone(mPage, mBefore, 65_000);
    await mPage.waitForTimeout(300);
    const mobileScrollOk = await mPage.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    const sendBtnBox = await mPage.getByRole('button', { name: 'Send' }).boundingBox();
    const sendBtnInsideViewport = Boolean(sendBtnBox && sendBtnBox.x + sendBtnBox.width <= 380);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'replay-mobile.png'), fullPage: false });
    await mPage.locator('section div.max-w-\\[90\\%\\]').last().scrollIntoViewIfNeeded().catch(() => {});
    await mPage.waitForTimeout(200);
    await mPage.screenshot({ path: path.join(OUT_DIR, 'replay-mobile-reply.png'), fullPage: false });

    report.mobile = {
      header_badge: mobileBadge,
      loader_seen: loaderSeenMobile,
      raw_ids_in_reply1: RAW_ID_RE.test(mReply1),
      no_horizontal_scroll: mobileScrollOk,
      send_button_inside_380px: sendBtnInsideViewport,
      reply1_preview: mReply1.slice(0, 260),
    };
    await mobileCtx.close();

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

runReplay().catch((err) => {
  console.error('REPLAY FAILED:', err);
  process.exit(1);
});
