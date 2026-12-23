import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { conversationRestrictions, type Diet, type UserRow } from '@/db/schema';
import type { SafetyProfile } from '@/services/safety';

export interface EffectiveRestrictions {
  extraAllergens: string[];
  overrideDiet: Diet | null;
  maxBudget: number | null;
  approvedConfirmationId: string | null;
}

export async function getConversationRestrictions(
  conversationId?: string | null,
): Promise<EffectiveRestrictions> {
  if (!conversationId) {
    return {
      extraAllergens: [],
      overrideDiet: null,
      maxBudget: null,
      approvedConfirmationId: null,
    };
  }
  const db = getDb();
  const [row] = await db
    .select()
    .from(conversationRestrictions)
    .where(eq(conversationRestrictions.conversationId, conversationId))
    .limit(1);

  return {
    extraAllergens: row?.extraAllergens ?? [],
    overrideDiet: row?.overrideDiet ?? null,
    maxBudget: row?.maxBudget ?? null,
    approvedConfirmationId: row?.approvedConfirmationId ?? null,
  };
}

export function buildSafetyProfile(
  user: Pick<UserRow, 'diet' | 'allergens'>,
  extra?: Partial<EffectiveRestrictions>,
): SafetyProfile {
  return {
    diet: user.diet,
    allergens: user.allergens ?? [],
    extraAllergens: extra?.extraAllergens ?? [],
    overrideDiet: extra?.overrideDiet ?? null,
  };
}
