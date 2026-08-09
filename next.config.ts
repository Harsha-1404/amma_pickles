import type { NextConfig } from "next";

const isAndroid = process.env.ANDROID_BUILD === 'true';

const nextConfig: NextConfig = {
  output: isAndroid ? 'export' : undefined,
  trailingSlash: isAndroid ? true : false,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async redirects() {
    if (isAndroid) return [];
    return [
      {
        source: '/pickles',
        destination: '/products',
        permanent: true,
      },
      {
        source: '/pickles/:path*',
        destination: '/products/:path*',
        permanent: true,
      }
    ];
  },
};

export default nextConfig;
