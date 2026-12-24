# ComicSurge Documentation

## Architecture Overview

ComicSurge uses a **FastAPI** backend serving a prebuilt **FAISS** vector index + in-memory **BM25** lexical index + title/synonym lookup, paired with a **Next.js 15 / React 19 / TypeScript** frontend.

The backend automatically supports **both**:
1. **Legacy dataset schema** (`anilist_manga.json` + `manga_index.faiss` without `index_meta.json`).
2. **Enriched v2 dataset schema** (adds `tags`, `countryOfOrigin`, `staff`, `recommendations`, `coverMedium`, HTML-cleaned descriptions, and `index_meta.json` with `model_name` + `id_order`).

## Backend API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Returns server status, loaded title count, and active embedding model |
| `GET` | `/filters` | Returns available genres, top tags, formats, statuses, origins, and year range |
| `GET` | `/autocomplete?q=&limit=&show_adult=` | Fast server-side prefix, synonym, and fuzzy title suggestions |
| `GET` | `/discover?show_adult=&limit=` | Returns Trending, Top Rated, Hidden Gems, Short Completed shelves + mood presets |
| `GET` | `/random?show_adult=&genre=&min_score=&origin=` | Picks a random quality title matching optional filters |
| `GET` | `/manga/{manga_id}?show_adult=` | Returns full metadata + top 6 quick related titles |
| `POST` | `/recommend` | Hybrid semantic + BM25 + title-boost search with filters, sorting, and pagination |
| `POST` | `/similar` | Zero-inference vector reconstruction similarity (`manga_id` or fuzzy `title`) blended with genre/tag overlap and AniList recommendation bonuses |
| `POST` | `/blend` | Multi-manga vector blending (`positive_ids`, optional `negative_ids`, optional `query` vibe steering) |
| `POST` | `/feedback` | Appends timestamped `good`/`bad` feedback entries to `feedback_log.jsonl` |

### Shared Filter / Pagination Fields (`POST /recommend`, `/similar`, `/blend`)

- `show_adult` (`bool`, default `false`)
- `min_score` (`float`, default `0.0`)
- `genres` / `exclude_genres` (`string[]`)
- `statuses` (`FINISHED` | `RELEASING` | `HIATUS` | `CANCELLED`)
- `formats` (`MANGA` | `ONE_SHOT` | `NOVEL`)
- `origin` (`Manga` | `Manhwa` | `Manhua` | `One-Shot` | `Novel`)
- `min_anilist_score` (`number`)
- `year_min` / `year_max` (`number`)
- `min_chapters` / `max_chapters` (`number`)
- `exclude_ids` (`number[]`)
- `sort` (`relevance` | `score` | `popularity` | `newest`)
- `offset` (`number`, default `0`) / `limit` (`number`, default `24`, max `60`)

## Environment Variables

### Backend (`BackEnd/.env`)
- `INDEX_FILE` (default `manga_index.faiss`)
- `DATA_FILE` (default `anilist_manga.json`)
- `META_FILE` (default `index_meta.json`)
- `INDEX_URL`, `DATA_URL`, `META_URL` (only required if the corresponding local file is missing)
- `EMBEDDING_MODEL` (optional override; otherwise read from `index_meta.json`, falling back to `sentence-transformers/all-MiniLM-L6-v2`)
- `CORS_ORIGINS` (comma-separated list, default `*`)

### Frontend (`FrontEnd/.env.local`)
- `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`)
- `NEXT_PUBLIC_API_TIMEOUT` (default `20000`)
- `NEXT_PUBLIC_APP_NAME` (default `ComicSurge`)
- `NEXT_PUBLIC_APP_URL`

## Rebuilding Data & Index

### Using Google Colab
Open `BackEnd/colab_build_dataset.ipynb` on a T4 GPU runtime to scrape AniList and build:
- `anilist_manga.json`
- `manga_index.faiss`
- `index_meta.json`

### Running Locally
```bash
cd BackEnd
python scraper.py --perPage 50 --output anilist_manga.json --state anilist_state.json
python index_builder.py --data anilist_manga.json --index manga_index.faiss --meta index_meta.json --model BAAI/bge-small-en-v1.5
```

Use `--maxPages 20` on `scraper.py` for a quick test scrape (~1,000 titles), or `--reset` to start fresh.

## Running Verification Tests

```bash
# Backend
python BackEnd/test_search_engine.py

# Frontend
cd FrontEnd
npx tsc --noEmit
npm run lint
npm run build
```
