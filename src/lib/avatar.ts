export const MAX_AVATAR_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB raw file limit
export const MAX_STORED_AVATAR_BYTES = 128 * 1024; // 128 KB after square resize
export const ALLOWED_PRESET_AVATARS = new Set([
  'chef',
  'dosa',
  'chilli',
  'bowl',
  'pot',
  'scooter',
]);

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

/**
 * Verifies real image magic bytes — never trusts file extensions or Content-Type headers.
 * Rejects SVG, HTML, scripts, and any other non-raster format.
 */
export function detectRasterImageMime(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF????WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function validateAvatarDataUrl(
  dataUrl: string,
): { ok: true; mime: AllowedImageMime; bytes: Uint8Array } | { ok: false; message: string; status: number } {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match?.[1] || !match[2]) {
    return {
      ok: false,
      message: 'Only JPG, PNG, or WebP images are allowed.',
      status: 400,
    };
  }
  const bytes = Uint8Array.from(Buffer.from(match[2], 'base64'));
  if (bytes.length > MAX_AVATAR_UPLOAD_BYTES) {
    return { ok: false, message: 'Image exceeds 2 MB limit.', status: 413 };
  }
  if (bytes.length > MAX_STORED_AVATAR_BYTES) {
    return { ok: false, message: 'Resized image must be under 128 KB.', status: 413 };
  }
  const detected = detectRasterImageMime(bytes);
  if (!detected || detected !== match[1]) {
    return { ok: false, message: 'Invalid image header bytes. Upload a real JPG, PNG, or WebP file.', status: 400 };
  }
  return { ok: true, mime: detected, bytes };
}
