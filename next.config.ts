import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const glslRule = { type: 'asset/source' } as const;

const isProd = process.env.NODE_ENV === 'production';

/**
 * Content-Security-Policy (production only; dev needs eval + websockets for HMR).
 * Pages are statically generated, so per-request nonces are impossible (see Next's CSP guide);
 * inline scripts are limited to the Next.js bootstrap, the ThemeScript and JSON-LD, hence
 * 'unsafe-inline' for scripts. No 'unsafe-eval' in production; 'wasm-unsafe-eval' is required for
 * the Draco/Basis WASM decoders (self-hosted under /draco and /basis). 'blob:' covers the states
 * worker and three's texture/worker helpers. No audio/video, plugins, frames or third parties.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob:${isProd ? '' : ' ws: wss:'}`,
  "worker-src 'self' blob:",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Permissions-Policy',
    value:
      'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), midi=(), accelerometer=(), gyroscope=(), magnetometer=(), autoplay=(), interest-cohort=()',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    const immutable = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];
    return [
      ...(isProd ? [{ source: '/:path*', headers: securityHeaders }] : []),
      { source: '/_next/static/:path*', headers: immutable },
      { source: '/models/:path*', headers: immutable },
      { source: '/textures/:path*', headers: immutable },
      { source: '/draco/:path*', headers: immutable },
      { source: '/basis/:path*', headers: immutable },
      { source: '/detect-gpu/:path*', headers: immutable },
    ];
  },
  turbopack: {
    rules: {
      '*.glsl': { loaders: ['raw-loader'], as: '*.js' },
    },
  },
  webpack(config) {
    config.module.rules.push({ test: /\.glsl$/, ...glslRule });
    return config;
  },
};

export default withNextIntl(nextConfig);
