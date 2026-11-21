import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['mongoose', 'mongodb-memory-server'],
};

export default nextConfig;
