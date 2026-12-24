import type { NextConfig } from 'next';

const PRIVATE_NO_STORE = [{ key: 'Cache-Control', value: 'private, no-store' }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    // Defense-in-depth: guarantee every personalised/auth/live endpoint is never edge-cached.
    // Truly public edge-cached endpoints live strictly under /api/catalog/* and /api/evals.
    return [
      { source: '/api/auth/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/cart/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/cart', headers: PRIVATE_NO_STORE },
      { source: '/api/orders/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/orders', headers: PRIVATE_NO_STORE },
      { source: '/api/chat/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/chat', headers: PRIVATE_NO_STORE },
      { source: '/api/groups/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/groups', headers: PRIVATE_NO_STORE },
      { source: '/api/eval/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/judge', headers: PRIVATE_NO_STORE },
      { source: '/api/health', headers: PRIVATE_NO_STORE },
      { source: '/api/restaurants/:path*', headers: PRIVATE_NO_STORE },
      { source: '/api/restaurants', headers: PRIVATE_NO_STORE },
      { source: '/mcp', headers: PRIVATE_NO_STORE },
    ];
  },
};

export default nextConfig;
