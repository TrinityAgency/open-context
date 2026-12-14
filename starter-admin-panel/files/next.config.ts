import type { NextConfig } from 'next';

// Nothing here is a trick: a self-contained server in .next/standalone (see README, "Deploy"), no powered-by header,
// and headers that keep the admin out of search engines and the signed-in pages out of every cache.
const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    const everywhere = [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'same-origin' },
    ];
    const never = [{ key: 'Cache-Control', value: 'no-store' }];
    return [
      { source: '/:path*', headers: everywhere },
      { source: '/admin/:path*', headers: never },
      { source: '/sign-in', headers: never },
    ];
  },
};

export default config;
