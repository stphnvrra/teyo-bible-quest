/**
 * Reject browser mutations from other origins. Requests without browser
 * origin metadata remain available to authenticated non-browser clients.
 * The host header is used because Next may receive an internal proxy URL.
 */
export function isSameOriginMutation(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site === 'cross-site' || site === 'same-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const host = request.headers.get('host') || new URL(request.url).host;
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:')
      && parsed.origin === origin && parsed.host === host;
  } catch {
    return false;
  }
}

export function rejectCrossOriginMutation(request: Request): Response | null {
  if (isSameOriginMutation(request)) return null;
  return Response.json({ success: false, error: { code: 'FORBIDDEN', message: 'Invalid request origin.' } }, { status: 403 });
}
