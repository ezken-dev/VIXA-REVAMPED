import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Work pictures and loops change rarely: let browsers and CDNs
  // keep them for a week so repeat visits start instantly.
  async headers() {
    const cache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=604800, stale-while-revalidate=86400',
      },
    ];
    return [
      {source: '/work/:path*', headers: cache},
      {source: '/loop/:path*', headers: cache},
      {source: '/world/:path*', headers: cache},
      {source: '/sound/:path*', headers: cache},
    ];
  },
  output: 'standalone',
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
