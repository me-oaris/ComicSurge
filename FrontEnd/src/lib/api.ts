import config from '@/config/env';
import type {
  BlendResponse,
  Comic,
  ComicDetail,
  DiscoverResponse,
  FilterOptions,
  HealthResponse,
  MangaSuggestion,
  PaginatedResults,
  SearchFilters,
  SimilarResponse,
} from '@/types/manga';

function buildFilterPayload(filters: Partial<SearchFilters>, excludeIds: number[] = []) {
  return {
    show_adult: filters.showAdult ?? false,
    genres: filters.genres && filters.genres.length > 0 ? filters.genres : undefined,
    exclude_genres:
      filters.excludeGenres && filters.excludeGenres.length > 0
        ? filters.excludeGenres
        : undefined,
    statuses: filters.statuses && filters.statuses.length > 0 ? filters.statuses : undefined,
    origin: filters.origin && filters.origin !== 'All' ? filters.origin : undefined,
    min_anilist_score: filters.minAnilistScore ?? undefined,
    min_chapters: filters.minChapters ?? undefined,
    max_chapters: filters.maxChapters ?? undefined,
    sort: filters.sort ?? 'relevance',
    exclude_ids: excludeIds.length > 0 ? excludeIds : undefined,
  };
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  externalSignal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.api.timeout);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const response = await fetch(`${config.api.url}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (body?.detail) detail = String(body.detail);
        else if (body?.error) detail = String(body.error);
      } catch {
        // Ignore non-JSON error body
      }
      throw new Error(detail);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw err;
      }
      throw new Error('Request timed out. Make sure the backend server is running.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const api = {
  health(signal?: AbortSignal) {
    return requestJson<HealthResponse>('/health', { method: 'GET' }, signal);
  },

  filters(signal?: AbortSignal) {
    return requestJson<FilterOptions>('/filters', { method: 'GET' }, signal);
  },

  discover(showAdult = false, limit = 12, signal?: AbortSignal) {
    const params = new URLSearchParams({
      show_adult: String(showAdult),
      limit: String(limit),
    });
    return requestJson<DiscoverResponse>(`/discover?${params.toString()}`, { method: 'GET' }, signal);
  },

  autocomplete(q: string, limit = 8, showAdult = false, signal?: AbortSignal) {
    const params = new URLSearchParams({
      q,
      limit: String(limit),
      show_adult: String(showAdult),
    });
    return requestJson<{ suggestions: MangaSuggestion[] }>(
      `/autocomplete?${params.toString()}`,
      { method: 'GET' },
      signal
    );
  },

  recommend(params: {
    query: string;
    filters: Partial<SearchFilters>;
    excludeIds?: number[];
    offset?: number;
    limit?: number;
    signal?: AbortSignal;
  }) {
    return requestJson<PaginatedResults>(
      '/recommend',
      {
        method: 'POST',
        body: JSON.stringify({
          query: params.query.trim(),
          offset: params.offset ?? 0,
          limit: params.limit ?? 24,
          ...buildFilterPayload(params.filters, params.excludeIds),
        }),
      },
      params.signal
    );
  },

  similar(params: {
    mangaId?: number | null;
    title?: string;
    filters: Partial<SearchFilters>;
    excludeIds?: number[];
    offset?: number;
    limit?: number;
    signal?: AbortSignal;
  }) {
    return requestJson<SimilarResponse>(
      '/similar',
      {
        method: 'POST',
        body: JSON.stringify({
          manga_id: params.mangaId ?? undefined,
          title: params.title?.trim() || undefined,
          offset: params.offset ?? 0,
          limit: params.limit ?? 24,
          ...buildFilterPayload(params.filters, params.excludeIds),
        }),
      },
      params.signal
    );
  },

  blend(params: {
    positiveIds: number[];
    negativeIds?: number[];
    query?: string;
    filters: Partial<SearchFilters>;
    excludeIds?: number[];
    offset?: number;
    limit?: number;
    signal?: AbortSignal;
  }) {
    return requestJson<BlendResponse>(
      '/blend',
      {
        method: 'POST',
        body: JSON.stringify({
          positive_ids: params.positiveIds,
          negative_ids: params.negativeIds && params.negativeIds.length > 0 ? params.negativeIds : undefined,
          query: params.query?.trim() || undefined,
          offset: params.offset ?? 0,
          limit: params.limit ?? 24,
          ...buildFilterPayload(params.filters, params.excludeIds),
        }),
      },
      params.signal
    );
  },

  mangaDetail(mangaId: number, showAdult = false, signal?: AbortSignal) {
    return requestJson<ComicDetail>(
      `/manga/${mangaId}?show_adult=${String(showAdult)}`,
      { method: 'GET' },
      signal
    );
  },

  randomManga(params: { showAdult?: boolean; genre?: string; origin?: string; minScore?: number }) {
    const search = new URLSearchParams({
      show_adult: String(params.showAdult ?? false),
      min_score: String(params.minScore ?? 70),
    });
    if (params.genre) search.set('genre', params.genre);
    if (params.origin && params.origin !== 'All') search.set('origin', params.origin);
    return requestJson<{ manga: Comic }>(`/random?${search.toString()}`, { method: 'GET' });
  },

  feedback(mangaId: number, feedback: 'good' | 'bad') {
    return requestJson<{ status: string }>('/feedback', {
      method: 'POST',
      body: JSON.stringify({ manga_id: mangaId, feedback }),
    });
  },
};
