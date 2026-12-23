import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { signupUser } from '@/services/auth.service';

config({ path: '.env.local' });

// Clearly synthetic, non-personal public demo account for judges/incognito testing.
const DEMO_EMAIL = 'demo@twiggy-eval.example';
const DEMO_PASSWORD = 'DemoPass#2026';

async function main() {
  const db = getDb();
  const [existing] = await db
    .select({ id: users.id, email: users.email, city: users.city, diet: users.diet })
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (existing) {
    console.log('Synthetic demo user already exists:', existing.email, existing.city, existing.diet);
    return;
  }

  const { user } = await signupUser({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    name: 'Demo Judge',
    address: 'Indiranagar 100 Feet Road, Bengaluru',
    city: 'Bengaluru',
    diet: 'veg',
    allergens: ['peanut'],
    default_budget: 500,
  });

  console.log('Created synthetic demo user:', user.email, user.city, user.diet, user.allergens);
}

main().catch((err) => {
  console.error('Failed to ensure demo user:', err);
  process.exit(1);
});
