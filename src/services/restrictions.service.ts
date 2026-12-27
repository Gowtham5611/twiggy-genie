import { and, asc, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  conversationRestrictions,
  conversations,
  messages,
  type Diet,
  type UserRow,
} from '@/db/schema';
import { AppError } from '@/lib/errors';
import { expandAllergen, tightenDiet, type SafetyProfile } from '@/services/safety';

export interface EffectiveRestrictions {
  extraAllergens: string[];
  overrideDiet: Diet | null;
  maxBudget: number | null;
  maxEtaMinutes: number | null;
  approvedConfirmationId: string | null;
  pendingConfirmationId: string | null;
  pendingCartHash: string | null;
  pendingRequiresHighValueAck: boolean;
  pendingTotal: number | null;
}

const EMPTY_RESTRICTIONS: EffectiveRestrictions = {
  extraAllergens: [],
  overrideDiet: null,
  maxBudget: null,
  maxEtaMinutes: null,
  approvedConfirmationId: null,
  pendingConfirmationId: null,
  pendingCartHash: null,
  pendingRequiresHighValueAck: false,
  pendingTotal: null,
};

export async function getConversationRestrictions(
  conversationId?: string | null,
): Promise<EffectiveRestrictions> {
  if (!conversationId) return { ...EMPTY_RESTRICTIONS };
  const db = getDb();
  const [row] = await db
    .select()
    .from(conversationRestrictions)
    .where(eq(conversationRestrictions.conversationId, conversationId))
    .limit(1);

  if (!row) return { ...EMPTY_RESTRICTIONS };
  return {
    extraAllergens: row.extraAllergens ?? [],
    overrideDiet: row.overrideDiet ?? null,
    maxBudget: row.maxBudget ?? null,
    maxEtaMinutes: row.maxEtaMinutes ?? null,
    approvedConfirmationId: row.approvedConfirmationId ?? null,
    pendingConfirmationId: row.pendingConfirmationId ?? null,
    pendingCartHash: row.pendingCartHash ?? null,
    pendingRequiresHighValueAck: row.pendingRequiresHighValueAck ?? false,
    pendingTotal: row.pendingTotal ?? null,
  };
}

const DIET_STRICTNESS: Record<Diet, number> = {
  nonveg: 0,
  eggetarian: 1,
  veg: 2,
  jain: 3,
};

export interface MergeRestrictionsResult {
  restrictions: EffectiveRestrictions;
  clearedPreview: boolean;
  tightenedReasons: string[];
}

/**
 * Merges newly stated chat restrictions into server-side conversation state.
 * Allergens are unioned and diet only tightens; budget and ETA only loosen on
 * explicit user relaxation cues. Whenever ANY restriction tightens, any active
 * pending preview/confirmation is atomically cleared in the same DB write.
 */
export async function mergeStickyRestrictionsWithMeta(
  conversationId: string,
  userDiet: Diet,
  incoming: {
    extraAllergens?: string[];
    overrideDiet?: Diet | null;
    maxBudget?: number | null;
    maxEtaMinutes?: number | null;
    clearBudget?: boolean;
    clearEta?: boolean;
  },
): Promise<MergeRestrictionsResult> {
  const current = await getConversationRestrictions(conversationId);
  const currentAllergenSet = new Set<string>(current.extraAllergens);
  // Allergies are strictly union-only; NEVER cleared from chat.
  const allergenSet = new Set<string>();
  const addedAllergens: string[] = [];
  for (const raw of [...current.extraAllergens, ...(incoming.extraAllergens ?? [])]) {
    for (const expanded of expandAllergen(raw)) {
      if (expanded) {
        if (!currentAllergenSet.has(expanded) && !allergenSet.has(expanded)) {
          addedAllergens.push(expanded);
        }
        allergenSet.add(expanded);
      }
    }
  }

  // Diet is strictly tighten-only; NEVER loosened from chat.
  const currentEffectiveDiet = current.overrideDiet ?? userDiet;
  const nextDiet = incoming.overrideDiet
    ? tightenDiet(currentEffectiveDiet, incoming.overrideDiet)
    : current.overrideDiet;
  const dietTightened =
    nextDiet !== null &&
    (DIET_STRICTNESS[nextDiet] ?? 0) > (DIET_STRICTNESS[currentEffectiveDiet] ?? 0);

  // Budget & ETA can be explicitly relaxed ONLY when the user's own message says so.
  const nextBudget = incoming.clearBudget
    ? incoming.maxBudget ?? null
    : incoming.maxBudget !== null && incoming.maxBudget !== undefined
      ? current.maxBudget === null
        ? incoming.maxBudget
        : Math.min(current.maxBudget, incoming.maxBudget)
      : current.maxBudget;
  const budgetTightened =
    nextBudget !== null && (current.maxBudget === null || nextBudget < current.maxBudget);

  const nextEta = incoming.clearEta
    ? incoming.maxEtaMinutes ?? null
    : incoming.maxEtaMinutes !== null && incoming.maxEtaMinutes !== undefined
      ? current.maxEtaMinutes === null
        ? incoming.maxEtaMinutes
        : Math.min(current.maxEtaMinutes, incoming.maxEtaMinutes)
      : current.maxEtaMinutes;
  const etaTightened =
    nextEta !== null && (current.maxEtaMinutes === null || nextEta < current.maxEtaMinutes);

  const tightenedReasons: string[] = [];
  if (addedAllergens.length > 0) tightenedReasons.push(`blocked ${addedAllergens.join(', ')}`);
  if (dietTightened && nextDiet) tightenedReasons.push(`diet tightened to ${nextDiet}`);
  if (budgetTightened && nextBudget !== null) tightenedReasons.push(`budget lowered to ₹${nextBudget}`);
  if (etaTightened && nextEta !== null) tightenedReasons.push(`delivery limit lowered to ${nextEta} min`);

  const hadPending = Boolean(
    current.pendingConfirmationId ||
      current.pendingRequiresHighValueAck ||
      current.approvedConfirmationId,
  );
  const shouldClearPreview = tightenedReasons.length > 0 && hadPending;

  const db = getDb();
  await db
    .insert(conversationRestrictions)
    .values({
      conversationId,
      extraAllergens: [...allergenSet],
      overrideDiet: nextDiet,
      maxBudget: nextBudget,
      maxEtaMinutes: nextEta,
      pendingConfirmationId: shouldClearPreview ? null : current.pendingConfirmationId,
      pendingCartHash: shouldClearPreview ? null : current.pendingCartHash,
      pendingRequiresHighValueAck: shouldClearPreview ? false : current.pendingRequiresHighValueAck,
      pendingTotal: shouldClearPreview ? null : current.pendingTotal,
      approvedConfirmationId: shouldClearPreview ? null : current.approvedConfirmationId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: conversationRestrictions.conversationId,
      set: {
        extraAllergens: [...allergenSet],
        overrideDiet: nextDiet,
        maxBudget: nextBudget,
        maxEtaMinutes: nextEta,
        ...(shouldClearPreview
          ? {
              pendingConfirmationId: null,
              pendingCartHash: null,
              pendingRequiresHighValueAck: false,
              pendingTotal: null,
              approvedConfirmationId: null,
            }
          : {}),
        updatedAt: new Date(),
      },
    });

  const restrictions = await getConversationRestrictions(conversationId);
  return {
    restrictions,
    clearedPreview: shouldClearPreview,
    tightenedReasons,
  };
}

export async function mergeStickyRestrictions(
  conversationId: string,
  userDiet: Diet,
  incoming: {
    extraAllergens?: string[];
    overrideDiet?: Diet | null;
    maxBudget?: number | null;
    maxEtaMinutes?: number | null;
    clearBudget?: boolean;
    clearEta?: boolean;
  },
): Promise<EffectiveRestrictions> {
  const { restrictions } = await mergeStickyRestrictionsWithMeta(conversationId, userDiet, incoming);
  return restrictions;
}

export async function setPendingPreview(
  conversationId: string,
  preview: {
    confirmationId: string | null;
    cartHash: string;
    requiresHighValueAck: boolean;
    total: number;
  },
): Promise<void> {
  const db = getDb();
  await db
    .insert(conversationRestrictions)
    .values({
      conversationId,
      pendingConfirmationId: preview.confirmationId,
      pendingCartHash: preview.cartHash,
      pendingRequiresHighValueAck: preview.requiresHighValueAck,
      pendingTotal: preview.total,
      approvedConfirmationId: null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: conversationRestrictions.conversationId,
      set: {
        pendingConfirmationId: preview.confirmationId,
        pendingCartHash: preview.cartHash,
        pendingRequiresHighValueAck: preview.requiresHighValueAck,
        pendingTotal: preview.total,
        approvedConfirmationId: null,
        updatedAt: new Date(),
      },
    });
}

export async function clearPendingPreview(conversationId: string): Promise<void> {
  const db = getDb();
  await db
    .update(conversationRestrictions)
    .set({
      pendingConfirmationId: null,
      pendingCartHash: null,
      pendingRequiresHighValueAck: false,
      pendingTotal: null,
      approvedConfirmationId: null,
      updatedAt: new Date(),
    })
    .where(eq(conversationRestrictions.conversationId, conversationId));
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

export async function getOrCreateConversation(
  userId: string,
  conversationId?: string | null,
  initialTitle?: string,
) {
  const db = getDb();
  if (conversationId) {
    const [existing] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
      .limit(1);
    if (!existing) {
      throw new AppError('CONVERSATION_NOT_FOUND', 'Conversation not found.', 404);
    }
    return existing;
  }

  const [created] = await db
    .insert(conversations)
    .values({
      userId,
      title: initialTitle ? initialTitle.slice(0, 60) : 'New Kitchen Ticket',
    })
    .returning();
  if (!created) {
    throw new AppError('CONVERSATION_CREATE_FAILED', 'Could not create conversation.', 500);
  }
  return created;
}

export async function listUserConversations(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt))
    .limit(30);
}

export async function renameUserConversation(
  userId: string,
  conversationId: string,
  rawTitle: string,
) {
  const title = rawTitle.trim().slice(0, 80);
  if (!title) {
    throw new AppError('INVALID_TITLE', 'Conversation title cannot be empty.', 400);
  }
  const db = getDb();
  const [updated] = await db
    .update(conversations)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning();
  if (!updated) {
    throw new AppError('CONVERSATION_NOT_FOUND', 'Conversation not found.', 404);
  }
  return updated;
}

export async function deleteUserConversation(userId: string, conversationId: string) {
  const db = getDb();
  const [deleted] = await db
    .delete(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning();
  if (!deleted) {
    throw new AppError('CONVERSATION_NOT_FOUND', 'Conversation not found.', 404);
  }
  return deleted;
}

export async function getConversationMessages(userId: string, conversationId: string) {
  const db = getDb();
  const [conv] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .limit(1);
  if (!conv) {
    throw new AppError('CONVERSATION_NOT_FOUND', 'Conversation not found.', 404);
  }
  return db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt))
    .limit(100);
}

export async function saveConversationMessage(input: {
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  toolTrace?: unknown;
}) {
  const db = getDb();
  await db.insert(messages).values({
    conversationId: input.conversationId,
    role: input.role,
    content: input.content,
    toolTrace: input.toolTrace ?? null,
  });
  await db
    .update(conversations)
    .set({ updatedAt: new Date() })
    .where(eq(conversations.id, input.conversationId));
}
