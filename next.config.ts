import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl).origin : 'https://*.supabase.co';
const supabaseSocket = supabaseOrigin.replace(/^http/, 'ws');
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' " + supabaseOrigin + ' ' + supabaseSocket +
    (process.env.NODE_ENV === 'development' ? ' ws://localhost:* ws://127.0.0.1:*' : ''),
].join('; ');

const nextConfig: NextConfig = {
  // Keep the development badge from covering the fixed guide button.
  devIndicators: false,
  // Keep isolated browser-test builds separate from the developer's server.
  ...(process.env.TEYO_E2E === '1' ? { distDir: '.next-e2e', devIndicators: false as const, typescript: { tsconfigPath: 'tsconfig.e2e.json' } } : {}),
  ...(process.env.TEYO_QA === '1' ? { distDir: '.next-qa', devIndicators: false as const, typescript: { tsconfigPath: 'tsconfig.e2e.json' } } : {}),
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ...(process.env.VERCEL_ENV === 'production'
          ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
      ],
    }, {
      source: '/api/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }, {
      source: '/media-cache/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }, {
      source: '/image-cache-sw.js',
      headers: [{ key: 'Cache-Control', value: 'no-cache' }],
    }, {
      source: '/image-variants.css',
      headers: [{ key: 'Cache-Control', value: 'no-cache' }],
    }];
  },
  images: { minimumCacheTTL: 86400 },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
