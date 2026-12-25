import { describe, expect, it } from 'vitest';
import { detectRasterImageMime, validateAvatarDataUrl } from '@/lib/avatar';

describe('Part C: Avatar magic-byte validation', () => {
  it('accepts valid JPEG, PNG, and WebP headers', () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

    expect(detectRasterImageMime(jpg)).toBe('image/jpeg');
    expect(detectRasterImageMime(png)).toBe('image/png');
    expect(detectRasterImageMime(webp)).toBe('image/webp');

    const b64 = Buffer.from(png).toString('base64');
    expect(validateAvatarDataUrl(`data:image/png;base64,${b64}`).ok).toBe(true);
  });

  it('rejects SVG, HTML, spoofed MIME types, and oversized payloads', () => {
    const svg = Buffer.from('<svg onload=alert(1)></svg>').toString('base64');
    expect(validateAvatarDataUrl(`data:image/svg+xml;base64,${svg}`).ok).toBe(false);
    // Spoofed as image/png with SVG bytes
    expect(validateAvatarDataUrl(`data:image/png;base64,${svg}`).ok).toBe(false);

    // Oversized (> 128 KB resized payload)
    const big = new Uint8Array(130 * 1024);
    big[0] = 0x89; big[1] = 0x50; big[2] = 0x4e; big[3] = 0x47;
    big[4] = 0x0d; big[5] = 0x0a; big[6] = 0x1a; big[7] = 0x0a;
    expect(validateAvatarDataUrl(`data:image/png;base64,${Buffer.from(big).toString('base64')}`).ok).toBe(false);
  });
});
