'use client';

import { useEffect, useRef, useState } from 'react';

const MOTION_EVENT = 'twiggy:motion-change';

/**
 * Shared lightweight animation control for every page scene:
 * - Pauses automatically when the browser tab is hidden (`visibilitychange`).
 * - Pauses automatically when scrolled off screen (`IntersectionObserver`).
 * - Syncs a persistent `"Reduce animation"` toggle via localStorage + custom event.
 */
export function useSceneMotion<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [offScreen, setOffScreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setReduced(localStorage.getItem('twiggy_reduce_motion') === '1');
      } catch {}
    };
    sync();
    window.addEventListener(MOTION_EVENT, sync);

    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);

    let observer: IntersectionObserver | null = null;
    if (ref.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry) setOffScreen(!entry.isIntersecting);
        },
        { threshold: 0.05 },
      );
      observer.observe(ref.current);
    }

    return () => {
      window.removeEventListener(MOTION_EVENT, sync);
      document.removeEventListener('visibilitychange', onVis);
      observer?.disconnect();
    };
  }, []);

  function toggleReduce() {
    const next = !reduced;
    setReduced(next);
    try {
      localStorage.setItem('twiggy_reduce_motion', next ? '1' : '0');
    } catch {}
    window.dispatchEvent(new Event(MOTION_EVENT));
  }

  return {
    ref,
    reduced,
    paused: reduced || tabHidden || offScreen,
    toggleReduce,
  };
}
