'use client';

import { useEffect } from 'react';

/** Cache public artwork in production. The worker deliberately excludes account data. */
export function ImageCacheRegistration({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    let active = true;
    const warm = () => {
      void navigator.serviceWorker.register('/image-cache-sw.js', { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(registration => {
          if (!active) return;
          const urls = performance.getEntriesByType('resource')
            .map(entry => entry.name)
            .filter(url => /\.(?:webp|png|jpe?g|svg|avif|ico)(?:\?|$)|\/_next\/image\?/i.test(url));
          registration.active?.postMessage({ type: 'cache-public-images', urls: [...new Set(urls)] });
        }).catch(() => { /* HTTP caching remains available if workers are blocked. */ });
    };
    if (document.readyState === 'complete') warm();
    else window.addEventListener('load', warm, { once: true });
    return () => { active = false; window.removeEventListener('load', warm); };
  }, [enabled]);
  return null;
}
