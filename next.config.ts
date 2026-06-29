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
};

export default nextConfig;
