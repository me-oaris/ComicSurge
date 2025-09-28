export const config = {
  api: {
    url: process.env.NEXT_PUBLIC_API_URL || 'localhost:3001',
    timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000', 10),
  },
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'ComicSurge',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://comicsurge.next.app',
  },
  features: {
    analytics: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS === 'true',
    debug: process.env.NEXT_PUBLIC_ENABLE_DEBUG === 'true',
  },
  analytics: {
    gaId: process.env.NEXT_PUBLIC_GA_ID,
    gtmId: process.env.NEXT_PUBLIC_GTM_ID,
  },
} as const;

export default config;
