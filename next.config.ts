import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the development badge from covering the fixed guide button.
  devIndicators: false,
  // Keep isolated browser-test builds separate from the developer's server.
  ...(process.env.TEYO_E2E === '1' ? { distDir: '.next-e2e', devIndicators: false as const, typescript: { tsconfigPath: 'tsconfig.e2e.json' } } : {}),
  async headers() {
    return [{
      source: '/api/:path*',
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }];
  },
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
