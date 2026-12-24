# ComicSurge

ComicSurge is a fast manga, manhwa, and manhua discovery platform powered by hybrid semantic + BM25 search, metadata filtering, multi-manga blending, and personal reading lists.

## What's New in v2

- **Instant search latency:** Removed the 300× per-request candidate re-encoding bottleneck; `/recommend` uses FAISS scores directly and `/similar` + `/blend` use `index.reconstruct()` (zero model inference).
- **Hybrid Search Engine (`BackEnd/search_engine.py`):** Reciprocal Rank Fusion combining dense semantic embeddings + BM25 lexical search + exact/prefix title boosts + subtle quality priors.
- **Server-Side Autocomplete (`GET /autocomplete`):** Replaced downloading the multi-MB `anilist_manga.json` into the browser with fast typo-tolerant backend title/synonym search.
- **Richer Metadata & Dataset Rebuild:** Upgraded `scraper.py` (tags, `countryOfOrigin`, creators, AniList community recommendations, HTML-cleaned descriptions) + `index_builder.py` (`BAAI/bge-small-en-v1.5`, `index_meta.json`).
- **Google Colab Notebook:** Ready-to-run `BackEnd/colab_build_dataset.ipynb` to scrape and build the FAISS index on a free Colab GPU.
- **Discovery & Personalization:** Discover shelves, Quick Mood presets, Surprise Me picker, Mix & Match blender, tri-state genre include/exclude filters, reading list (`localStorage` + JSON export/import), URL-synced state, and a Light/Dark theme toggle keeping the yellow/neutral brand palette.

## Setup Instructions

### 1. Backend Setup

```bash
cd BackEnd
pip install -r requirements.txt
uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

Place `anilist_manga.json`, `manga_index.faiss`, and (optionally) `index_meta.json` in `BackEnd/`, **or** set `DATA_URL`, `INDEX_URL`, and optional `META_URL` in `BackEnd/.env` to auto-download them on startup.

### 2. Frontend Setup

```bash
cd FrontEnd
npm install
npm run dev
```

Create `FrontEnd/.env.local` if your backend runs on a non-default URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_API_TIMEOUT=20000
```

Open `http://localhost:3000`.

### 3. Rebuilding the Dataset & Index (Google Colab or Local)

- **Google Colab (recommended):** Open `BackEnd/colab_build_dataset.ipynb`, select a GPU runtime, and run all cells.
- **Local CLI:**
  ```bash
  cd BackEnd
  python scraper.py --perPage 50
  python index_builder.py --model BAAI/bge-small-en-v1.5
  ```

## Project Structure

- `BackEnd/search_engine.py`: Hybrid search, filtering, similarity, blending, autocomplete, discovery
- `BackEnd/server.py`: FastAPI server with lifespan loading, CORS, and REST endpoints
- `BackEnd/scraper.py`: Resumable atomic AniList GraphQL scraper
- `BackEnd/index_builder.py`: Rich metadata FAISS index builder (`index_meta.json` + `manga_index.faiss`)
- `BackEnd/colab_build_dataset.ipynb`: Colab GPU build notebook
- `BackEnd/test_search_engine.py`: Unit tests for the search engine
- `FrontEnd/src/app/page.tsx`: Main app shell with URL sync & `<Suspense>`
- `FrontEnd/src/components/`: `Header`, `FilterBar`, `MangaAutocomplete`, `MangaCard`, `MangaModal`, `DiscoverSection`, `BlendPanel`, `LibraryView`, `SkeletonGrid`
- `FrontEnd/src/lib/api.ts`: Typed API client
- `FrontEnd/src/hooks/`: `useTheme`, `useLibrary`

## License

MIT License
