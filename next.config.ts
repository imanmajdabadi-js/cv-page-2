import type { NextConfig } from 'next';

const glslRule = { type: 'asset/source' } as const;

const nextConfig: NextConfig = {
  reactStrictMode: true,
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

export default nextConfig;
