import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('sign up -> chat with Genie -> approve -> track order on /orders', async ({ page }) => {
  const uniqueEmail = `e2e-${randomUUID()}@example.com`;
  const password = `Pass_${randomUUID().slice(0, 10)}`;

  // 1. Landing page + live allergen demo check
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Twiggy Genie' })).toBeVisible();
  await expect(page.getByText('Bhel Puri (Regular)')).toBeVisible();
  await expect(page.getByText(/ALLERGEN_VIOLATION/).first()).toBeVisible();

  // 2. Sign up
  await page.goto('/signup');
  await page.getByLabel('Name').fill('Playwright Tester');
  await page.getByLabel('City').selectOption('Bengaluru');
  await page.getByLabel('Email').fill(uniqueEmail);
  await page.getByLabel(/Password/).fill(password);
  await page.getByLabel('Delivery Address').fill('12 MG Road, Bengaluru');
  await page.getByLabel('Diet').selectOption('veg');
  await page.getByRole('button', { name: /\+ peanut/i }).click();
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/genie/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: 'Genie Order Desk' })).toBeVisible();

  // 3. Chat with Genie (real streaming call through /mcp)
  const input = page.getByPlaceholder(/Ask Genie/i);
  await input.fill('Add one spicy veg dish under 300 and preview my order.');
  await page.getByRole('button', { name: 'Send' }).click();

  // Wait for the approval stamp control to appear on the live ticket
  const stampBtn = page.getByRole('button', { name: /Hold to Stamp Order/i });
  await expect(stampBtn).toBeVisible({ timeout: 45_000 });

  // 4. Approve via keyboard Space/Enter or clear "yes" (use clear "yes" OR accessible button)
  await input.fill('yes');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/STAMPED · PLACED/i)).toBeVisible({ timeout: 25_000 });

  // 5. Navigate to /orders and verify live SSE order tracking renders
  await page.goto('/orders');
  await expect(page.getByRole('heading', { name: 'Your Orders' })).toBeVisible();
  await expect(page.getByText(/LIVE SSE|PLACED|ACCEPTED|PREPARING/i).first()).toBeVisible();
});
