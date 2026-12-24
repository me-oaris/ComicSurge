function normalizeApiUrl(rawUrl?: string): string {
  const fallback = 'http://localhost:8000';
  const trimmed = (rawUrl || fallback).trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')) {
    return `http://${trimmed}`;
  }
  return `https://${trimmed}`;
}

export const config = {
  api: {
    url: normalizeApiUrl(process.env.NEXT_PUBLIC_API_URL),
    timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '20000', 10),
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
