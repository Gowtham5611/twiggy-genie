'use client';

import type { ReactNode } from 'react';
import { useSceneMotion } from '@/components/scenes/useSceneMotion';

/**
 * Shared full-screen fixed background layer behind all page content.
 * Strictly pointer-events-none, fixed inset-0, z-0, pauses when tab is hidden.
 */
export function PageBackdrop({
  scene,
  className = '',
  children,
}: {
  scene: string;
  className?: string;
  children: ReactNode;
}) {
  const { paused } = useSceneMotion();

  return (
    <div
      aria-hidden="true"
      data-scene={scene}
      data-scene-backdrop="true"
      data-paused={paused ? 'true' : 'false'}
      className={`pointer-events-none fixed inset-0 z-0 select-none overflow-hidden ${
        paused ? 'scene-paused' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
