import { isIP } from 'node:net';

// Vercel overwrites X-Forwarded-For at its edge. Other hosts must configure
// their own trusted proxy before accepting forwarded addresses.
export function trustedClientAddress(request: Request, vercel = process.env.VERCEL === '1') {
  if (!vercel) return 'unknown';
  const address = request.headers.get('x-forwarded-for')?.trim();
  return address && isIP(address) ? address : 'unknown';
}
