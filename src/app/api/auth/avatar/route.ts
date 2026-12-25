import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { ALLOWED_PRESET_AVATARS, validateAvatarDataUrl } from '@/lib/avatar';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};

/**
 * Owner-only avatar image endpoint. Never exposes another user's uploaded image.
 */
export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    if (!user.avatarDataUrl) {
      return new Response('Not found', { status: 404, headers: PRIVATE_HEADERS });
    }
    const checked = validateAvatarDataUrl(user.avatarDataUrl);
    if (!checked.ok) {
      return new Response('Not found', { status: 404, headers: PRIVATE_HEADERS });
    }
    return new Response(Buffer.from(checked.bytes), {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        'Content-Type': checked.mime,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let body: { preset?: string; data_url?: string };
    try {
      body = (await request.json()) as { preset?: string; data_url?: string };
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }

    const db = getDb();
    if (typeof body.preset === 'string') {
      const preset = body.preset.trim().toLowerCase();
      if (!ALLOWED_PRESET_AVATARS.has(preset)) {
        throw new AppError('INVALID_AVATAR_PRESET', 'Unknown avatar preset.', 400);
      }
      await db
        .update(users)
        .set({ avatarPreset: preset, avatarDataUrl: null })
        .where(eq(users.id, user.id));
      return Response.json(
        { avatar_preset: preset, has_avatar_upload: false },
        { headers: PRIVATE_HEADERS },
      );
    }

    if (typeof body.data_url === 'string') {
      const checked = validateAvatarDataUrl(body.data_url);
      if (!checked.ok) {
        throw new AppError('INVALID_AVATAR_IMAGE', checked.message, checked.status);
      }
      // Store ONLY re-encoded clean bytes (strips any metadata/EXIF).
      const cleanDataUrl = `data:${checked.mime};base64,${Buffer.from(checked.bytes).toString('base64')}`;
      await db
        .update(users)
        .set({ avatarDataUrl: cleanDataUrl })
        .where(eq(users.id, user.id));
      return Response.json(
        { avatar_preset: user.avatarPreset ?? 'chef', has_avatar_upload: true },
        { headers: PRIVATE_HEADERS },
      );
    }

    throw new AppError('INVALID_AVATAR_REQUEST', 'Provide either preset or data_url.', 400);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const db = getDb();
    await db
      .update(users)
      .set({ avatarPreset: 'chef', avatarDataUrl: null })
      .where(eq(users.id, user.id));
    return Response.json(
      { avatar_preset: 'chef', has_avatar_upload: false },
      { headers: PRIVATE_HEADERS },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
