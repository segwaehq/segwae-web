import type { NextConfig } from "next";

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.getsegwae.com', // keep in sync with SITE_DOMAIN in lib/site.ts
      },
      // TEMPORARY: old image host, kept only so pages don't throw on rows not yet rewritten.
      // Remove once migrations/2026-11-25_domain_getsegwae.sql has been run in Supabase.
      {
        protocol: 'https',
        hostname: 'images.segwae.com',
      },
    ],
  },
};

export default nextConfig;
