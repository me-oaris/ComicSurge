export function getHighResCover(
  primary?: string | null,
  fallback?: string | null
): string {
  const raw = (primary || fallback || '').trim();
  if (!raw) return '/placeholder-comic.svg';
  if (raw.includes('anilistcdn')) {
    if (raw.includes('/cover/small/')) {
      return raw.replace('/cover/small/', '/cover/large/');
    }
    if (raw.includes('/cover/medium/')) {
      return raw.replace('/cover/medium/', '/cover/large/');
    }
  }
  return raw;
}

export function getThumbCover(url?: string | null): string {
  const raw = (url || '').trim();
  if (!raw) return '/placeholder-comic.svg';
  if (raw.includes('anilistcdn') && raw.includes('/cover/small/')) {
    return raw.replace('/cover/small/', '/cover/medium/');
  }
  return raw;
}
