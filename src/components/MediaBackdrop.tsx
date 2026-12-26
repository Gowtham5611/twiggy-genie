'use client';

import { useEffect, useRef, useState } from 'react';
import { AVAILABLE_VIDEOS, type VideoMediaName } from '@/lib/media-manifest';

const GRADIENT_CLASS: Record<VideoMediaName, string> = {
  home: 'media-grad-home',
  auth: 'media-grad-auth',
  genie: 'media-grad-genie',
  orders: 'media-grad-orders',
  group: 'media-grad-group',
};

/**
 * Reusable realistic video/poster backdrop with rich culinary gradient fallback.
 * - Never renders cartoon art when media files are missing.
 * - Respects prefers-reduced-motion and navigator.connection.saveData (poster only).
 * - Lazy-loads video via IntersectionObserver and pauses when hidden or off-screen.
 */
export function MediaBackdrop({
  name,
  className = '',
  overlayClassName = 'bg-gradient-to-t from-black/70 via-black/35 to-black/30',
  posterOnly = false,
}: {
  name: VideoMediaName;
  className?: string;
  overlayClassName?: string;
  posterOnly?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [disableVideo, setDisableVideo] = useState(posterOnly);
  const [mediaFailed, setMediaFailed] = useState(false);

  const avail = AVAILABLE_VIDEOS[name];
  const hasVideo = !mediaFailed && !disableVideo && (avail.webm || avail.mp4);
  const hasPoster = avail.poster;

  useEffect(() => {
    if (posterOnly) {
      setDisableVideo(true);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const conn = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const saveData = Boolean(conn?.saveData);
    setDisableVideo(Boolean(reduced || saveData));

    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);

    let obs: IntersectionObserver | null = null;
    if (containerRef.current && typeof IntersectionObserver !== 'undefined') {
      obs = new IntersectionObserver(
        ([entry]) => setInView(Boolean(entry?.isIntersecting)),
        { threshold: 0.05 },
      );
      obs.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      obs?.disconnect();
    };
  }, [posterOnly]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !hasVideo) return;
    if (tabHidden || !inView) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  }, [tabHidden, inView, hasVideo]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-media-backdrop={name}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${GRADIENT_CLASS[name]} ${className}`}
    >
      {/* Subtle photographic bokeh/lighting texture (no cartoons) */}
      <div className="media-sheen absolute inset-0" />

      {hasPoster && !hasVideo && (
        <img
          src={`/media/${name}-poster.jpg`}
          alt=""
          loading="lazy"
          onError={() => setMediaFailed(true)}
          className="h-full w-full object-cover"
        />
      )}

      {hasVideo && inView && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={hasPoster ? `/media/${name}-poster.jpg` : undefined}
          onError={() => setMediaFailed(true)}
          className="h-full w-full object-cover"
        >
          {avail.webm && <source src={`/media/${name}.webm`} type="video/webm" />}
          {avail.mp4 && <source src={`/media/${name}.mp4`} type="video/mp4" />}
        </video>
      )}

      {/* Contrast scrim so all overlaid typography remains crisp AA/AAA */}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}
