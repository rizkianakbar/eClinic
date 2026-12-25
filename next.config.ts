import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Screen language per staff member (i18n/request.ts). Messages are precompiled at build time: no ICU parser
// in the browser bundle, and formatting is a plain function call.
const withNextIntl = createNextIntlPlugin({
  requestConfig: './src/i18n/request.ts',
  experimental: { messages: { path: './messages', format: 'json', locales: ['id', 'en'], precompile: true } },
});

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : '';

const nextConfig: NextConfig = {
  // Dev logs print every Server Action's arguments: passwords, NIK, names, SOAP. Never log those.
  logging: { serverFunctions: false },
  // Uploads: logo (1 MB) and Excel imports (up to 4 MB), plus multipart overhead. Default is 1 MB.
  experimental: {
    serverActions: { bodySizeLimit: '5mb' },
    // Client router cache: a page visited (dynamic) or warmed on hover (static = full prefetch) is reused
    // for 30 s, so going back to a tab is instant. Every mutation calls router.refresh(), which clears it,
    // and live screens (queue, cashier, pharmacy) refresh themselves on Realtime events.
    staleTimes: { dynamic: 30, static: 30 },
  },
  poweredByHeader: false,
  // Every response: no framing (clickjacking on shared clinic PCs), no MIME sniffing, no full URLs leaked to other
  // sites, HTTPS pinned, and no powerful browser features the app never uses.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
          },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
  // Clinic logo: signed URLs from the private Storage bucket.
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: 'https', hostname: supabaseHost, pathname: '/storage/v1/object/sign/**' }]
      : [],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default withNextIntl(nextConfig);
