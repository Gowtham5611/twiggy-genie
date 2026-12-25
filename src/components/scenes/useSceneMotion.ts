'use client';

import { useEffect, useState } from 'react';

/**
 * Shared lightweight animation pause controller for page backgrounds:
 * - Pauses automatically when the browser tab is hidden (`visibilitychange`).
 * - Device `prefers-reduced-motion: reduce` is enforced automatically in CSS.
 * - No manual toggle or saved localStorage override.
 */
export function useSceneMotion() {
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return { paused: tabHidden };
}
