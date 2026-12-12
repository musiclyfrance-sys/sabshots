import type { NextConfig } from 'next'
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare'

const nextConfig: NextConfig = {
  images: {
    qualities: [75, 85, 90],
    // Photos are stored at 1600px max, so wider variants would only cost
    // extra Cloudflare Images transformations without adding detail.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.sabshots.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        // Only www.sabshots.com may be indexed. Test URLs (workers.dev, previews)
        // and the apex stay invisible to search engines.
        source: '/:path*',
        missing: [{ type: 'host', value: 'www.sabshots.com' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
}

export default nextConfig

// Gives `next dev` access to the Cloudflare bindings (R2) declared in wrangler.jsonc.
initOpenNextCloudflareForDev()
