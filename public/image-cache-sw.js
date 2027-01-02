const IMAGE_CACHE = "teyo-public-images-f6901274d7f42153";
/* Public artwork only. API responses, HTML, avatars and remote URLs are never stored. */
const MAX_IMAGES = 160;
function publicImage(value) {
  try {
    const url = new URL(value, self.location.origin);
    if (url.origin !== self.location.origin) return false;
    const source = url.pathname === '/_next/image' ? url.searchParams.get('url') : url.pathname;
    return !!source && /^(?:\/assets\/|\/media-cache\/|\/images\/|\/teyo-logo\.png$)/.test(source)
      && /\.(?:webp|png|jpe?g|svg|avif|ico)$/i.test(source) && !source.includes('..');
  } catch { return false; }
}
async function remember(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const stored = await cache.match(request);
  if (stored) return stored;
  const response = await fetch(request);
  if (response.ok && !response.redirected && response.type === 'basic') {
    try {
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_IMAGES)).map(key => cache.delete(key)));
    } catch { /* Storage may be unavailable or full. */ }
  }
  return response;
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(key => key.startsWith('teyo-public-images-') && key !== IMAGE_CACHE)
    .map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.method === 'GET' && publicImage(event.request.url)) {
    event.respondWith(remember(event.request).catch(() => fetch(event.request)));
  }
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-public-images' || !Array.isArray(event.data.urls)) return;
  event.waitUntil(Promise.all(event.data.urls.slice(0, MAX_IMAGES).filter(publicImage).map(url =>
    remember(new Request(url, { credentials: 'omit', cache: 'force-cache' })).catch(() => undefined))));
});
