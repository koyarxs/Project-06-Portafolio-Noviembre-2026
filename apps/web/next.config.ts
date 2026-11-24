import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const hosts = (process.env.IMAGE_HOSTS ?? '').split(',').map(host => host.trim()).filter(Boolean);
const workerBuild = process.env.PORTFOLIO_WORKER_BUILD === '1';
if (hosts.some(host => !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(host))) {
  throw new Error('IMAGE_HOSTS must contain exact public DNS hostnames');
}
const config: NextConfig = {
  poweredByHeader: false,
  experimental: { cpus: 1 },
  turbopack: { root: fileURLToPath(new URL('../..', import.meta.url)) },
  images: {
    unoptimized: workerBuild,
    remotePatterns: hosts.map(hostname => ({ protocol: 'https' as const, hostname, pathname: '/**' })),
    dangerouslyAllowSVG: false,
    maximumRedirects: 0,
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      ...(workerBuild ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
};
export default async function nextConfig(phase: string) {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    const { initOpenNextCloudflareForDev } = await import('@opennextjs/cloudflare');
    await initOpenNextCloudflareForDev();
  }
  return config;
}
