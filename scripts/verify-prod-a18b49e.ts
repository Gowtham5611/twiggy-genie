import { chromium } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app';

async function main() {
  const report: Record<string, unknown> = { base_url: BASE_URL };

  // 1. Fresh eval token (isolated user)
  const tokRes = await fetch(`${BASE_URL}/api/eval/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
      budget: 500,
    }),
  });
  if (!tokRes.ok) throw new Error(`eval/token failed: ${tokRes.status}`);
  const { token } = (await tokRes.json()) as { token: string };
  const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  report.eval_token_ok = true;

  // 2. Cart -> preview -> confirmation -> order -> track -> cancel via real REST API
  const r001 = await fetch(`${BASE_URL}/api/restaurants/R001`, { headers: auth }).then((r) => r.json());
  const firstSafe = r001.menu.find((d: any) => d.safety_status === 'safe');
  if (!firstSafe) throw new Error('No safe dish on R001');
  report.r001_allergen_data_status = firstSafe.allergen_data_status ?? null;

  const addRes = await fetch(`${BASE_URL}/api/cart/items`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ dish_id: firstSafe.dish_id, quantity: 1 }),
  });
  if (!addRes.ok) throw new Error(`cart add failed: ${addRes.status}`);
  const added = await addRes.json();
  report.cart_total = added.cart?.total ?? null;

  const prevRes = await fetch(`${BASE_URL}/api/orders/preview`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({}),
  });
  if (!prevRes.ok) throw new Error(`preview failed: ${prevRes.status}`);
  const preview = await prevRes.json();
  if (!preview.confirmation_id) throw new Error('Missing confirmation_id');

  const placeRes = await fetch(`${BASE_URL}/api/orders/place`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ confirmation_id: preview.confirmation_id }),
  });
  if (!placeRes.ok) throw new Error(`place failed: ${placeRes.status}`);
  const placed = await placeRes.json();
  const orderId = placed.order?.id;
  report.order_placed_status = placed.order?.status ?? null;

  const trackRes = await fetch(`${BASE_URL}/api/orders/${orderId}`, { headers: auth });
  report.track_ok = trackRes.ok;

  const cancelRes = await fetch(`${BASE_URL}/api/orders/${orderId}/cancel`, {
    method: 'POST',
    headers: auth,
  });
  report.cancel_ok = cancelRes.ok;

  // 3. Error handling checks (401 missing auth, 404 bad restaurant)
  const unauthRes = await fetch(`${BASE_URL}/api/cart`);
  const badRestRes = await fetch(`${BASE_URL}/api/restaurants/R99999`);
  report.error_401_ok = unauthRes.status === 401;
  report.error_404_ok = badRestRes.status === 404;

  // 4. Playwright check: Safety Passport on /restaurants/R001 & /evals page + Signup/Login pages
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    await page.goto(`${BASE_URL}/restaurants/R001`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.getByRole('button', { name: /Safety Passport/i }).first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.getByRole('button', { name: /Safety Passport/i }).first().click();
    const passportVisible = await page.getByText(/cross-contamination/i).first().isVisible();
    report.safety_passport_ui_ok = passportVisible;

    await page.goto(`${BASE_URL}/evals`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.getByText(/Eval Dashboard/i).waitFor({ state: 'visible', timeout: 15_000 });
    await page.getByText(/87\.5%|35\/40/i).first().waitFor({ state: 'visible', timeout: 15_000 });
    report.evals_page_ok = true;

    await page.goto(`${BASE_URL}/signup`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.getByRole('button', { name: /Create Account|Sign up/i }).first().waitFor({ state: 'visible', timeout: 10_000 });
    report.signup_page_ok = true;

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    await page.getByRole('button', { name: /Log in|Sign in/i }).first().waitFor({ state: 'visible', timeout: 10_000 });
    report.login_page_ok = true;
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error('PROD VERIFY FAILED:', e);
  process.exit(1);
});
