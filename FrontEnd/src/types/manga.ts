export type SearchMode = 'search' | 'similar' | 'blend' | 'library';

export type SortOption = 'relevance' | 'score' | 'popularity' | 'newest';

export type ReadingStatus = 'plan_to_read' | 'reading' | 'completed';

export interface Comic {
  id: number;
  title: string;
  altTitle?: string | null;
  score: number;
  matchScore?: number | null;
  averageScore?: number | null;
  popularity?: number;
  favourites?: number;
  url: string;
  cover: string;
  coverLarge?: string;
  bannerImage?: string | null;
  color?: string | null;
  desc: string;
  genres?: string[];
  tags?: string[];
  authors?: string[];
  status?: string | null;
  format?: string | null;
  origin?: string | null;
  year?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  isAdult?: boolean;
}

export interface ComicDetail extends Comic {
  titles?: {
    preferred: string;
    english?: string | null;
    romaji?: string | null;
    native?: string | null;
    synonyms?: string[];
  };
  similar: Comic[];
}

export interface MangaSuggestion {
  id: number;
  title: string;
  cover: string;
  year?: number | null;
  score?: number | null;
  format?: string | null;
  origin?: string | null;
  matchedOn?: string | null;
}

export interface SearchFilters {
  genres: string[];
  excludeGenres: string[];
  statuses: string[];
  origin: string;
  minAnilistScore: number | null;
  maxChapters: number | null;
  minChapters: number | null;
  sort: SortOption;
  showAdult: boolean;
}

export const DEFAULT_FILTERS: SearchFilters = {
  genres: [],
  excludeGenres: [],
  statuses: [],
  origin: 'All',
  minAnilistScore: null,
  maxChapters: null,
  minChapters: null,
  sort: 'relevance',
  showAdult: false,
};

export interface PaginatedResults {
  results: Comic[];
  total: number;
  offset: number;
  limit: number;
  has_more: boolean;
}

export interface SimilarResponse extends PaginatedResults {
  base: Comic;
}

export interface BlendResponse extends PaginatedResults {
  seeds: Comic[];
}

export interface MoodPreset {
  id: string;
  label: string;
  description: string;
  query: string;
  filters?: {
    genres?: string[];
    exclude_genres?: string[];
    statuses?: string[];
    max_chapters?: number;
    min_anilist_score?: number;
    origin?: string;
  };
}

export interface DiscoverResponse {
  trending: Comic[];
  top_rated: Comic[];
  hidden_gems: Comic[];
  short_completed: Comic[];
  presets: MoodPreset[];
}

export interface FilterOptions {
  genres: string[];
  tags: string[];
  formats: string[];
  statuses: string[];
  origins: string[];
  year_range: [number, number];
}

export interface LibraryEntry {
  comic: Comic;
  status?: ReadingStatus;
  favorite: boolean;
  updatedAt: string;
}

export interface HealthResponse {
  status: string;
  titles: number;
  model: string;
}
