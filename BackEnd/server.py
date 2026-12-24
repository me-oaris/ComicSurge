import gzip
import json
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

import faiss
import requests
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer

from search_engine import MangaSearchEngine

load_dotenv()

DATA_DIR = os.environ.get("DATA_DIR", ".")
os.makedirs(DATA_DIR, exist_ok=True)

INDEX_FILE = os.path.join(DATA_DIR, os.environ.get("INDEX_FILE", "manga_index.faiss"))
_DEFAULT_DATA_NAME = os.environ.get("DATA_FILE", "anilist_manga.json.gz")
DATA_FILE = os.path.join(DATA_DIR, _DEFAULT_DATA_NAME)
_LEGACY_DATA_FILE = os.path.join(DATA_DIR, "anilist_manga.json")
META_FILE = os.path.join(DATA_DIR, os.environ.get("META_FILE", "index_meta.json"))
FEEDBACK_FILE = os.path.join(DATA_DIR, os.environ.get("FEEDBACK_FILE", "feedback_log.jsonl"))

INDEX_URL = os.environ.get(
    "INDEX_URL",
    "https://huggingface.co/datasets/lucian-xx/manga-recs/resolve/main/manga_index.faiss",
)
DATA_URL = os.environ.get(
    "DATA_URL",
    "https://huggingface.co/datasets/lucian-xx/manga-recs/resolve/main/anilist_manga.json.gz",
)
META_URL = os.environ.get(
    "META_URL",
    "https://huggingface.co/datasets/lucian-xx/manga-recs/resolve/main/index_meta.json",
)
DEFAULT_MODEL = os.environ.get("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")

CORS_ORIGINS_RAW = os.environ.get("CORS_ORIGINS", "*")
CORS_ORIGINS = [o.strip() for o in CORS_ORIGINS_RAW.split(",") if o.strip()] or ["*"]

engine: Optional[MangaSearchEngine] = None
active_model_name: str = DEFAULT_MODEL


def download_if_missing(filename: str, url: Optional[str], required: bool = True) -> bool:
    if os.path.exists(filename):
        return True
    if not url:
        if required:
            raise RuntimeError(
                f"Missing required local file '{filename}' and no download URL env var is configured."
            )
        return False

    print(f"Downloading {filename} from {url}...", flush=True)
    tmp_path = f"{filename}.tmp"
    with requests.get(url, stream=True, timeout=120) as r:
        r.raise_for_status()
        with open(tmp_path, "wb") as f:
            for chunk in r.iter_content(chunk_size=65536):
                if chunk:
                    f.write(chunk)
    os.replace(tmp_path, filename)
    print(f"Downloaded {filename}.", flush=True)
    return True


def download_index_if_missing(filename: str, url: Optional[str]) -> bool:
    if os.path.exists(filename):
        return True
    if not url:
        raise RuntimeError(
            f"Missing required local index '{filename}' and no INDEX_URL env var is configured."
        )

    print(f"Checking index URL: {url}...", flush=True)
    tmp_path = f"{filename}.tmp"
    with requests.get(url, stream=True, timeout=120) as r:
        if r.status_code == 200:
            print(f"Downloading {filename} from {url}...", flush=True)
            with open(tmp_path, "wb") as f:
                for chunk in r.iter_content(chunk_size=65536):
                    if chunk:
                        f.write(chunk)
            os.replace(tmp_path, filename)
            print(f"Downloaded {filename}.", flush=True)
            return True
        if r.status_code != 404:
            r.raise_for_status()

    # Fallback: sequentially download chunked parts (.part0, .part1, ...)
    print(f"Single index file not found at {url}; trying chunked parts (.part0, .part1, ...)...", flush=True)
    parts_downloaded = 0
    try:
        with open(tmp_path, "wb") as out_f:
            while True:
                part_url = f"{url}.part{parts_downloaded}"
                with requests.get(part_url, stream=True, timeout=120) as pr:
                    if pr.status_code == 404:
                        break
                    pr.raise_for_status()
                    print(f"Downloading {part_url}...", flush=True)
                    for chunk in pr.iter_content(chunk_size=65536):
                        if chunk:
                            out_f.write(chunk)
                    parts_downloaded += 1
        if parts_downloaded == 0:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
            raise RuntimeError(f"Could not find {url} or any .partN chunks.")
        os.replace(tmp_path, filename)
        print(f"Reassembled {filename} from {parts_downloaded} parts.", flush=True)
        return True
    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise


def _load_manga_json(path: str) -> dict:
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            return json.load(f)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_engine() -> MangaSearchEngine:
    global active_model_name

    download_index_if_missing(INDEX_FILE, INDEX_URL)
    data_path = DATA_FILE
    if not os.path.exists(DATA_FILE) and os.path.exists(_LEGACY_DATA_FILE) and not DATA_URL:
        data_path = _LEGACY_DATA_FILE
    else:
        download_if_missing(DATA_FILE, DATA_URL, required=True)
    has_meta = download_if_missing(META_FILE, META_URL, required=False)

    meta = {}
    if has_meta and os.path.exists(META_FILE):
        with open(META_FILE, "r", encoding="utf-8") as f:
            meta = json.load(f)

    active_model_name = os.environ.get("EMBEDDING_MODEL") or meta.get("model_name") or DEFAULT_MODEL
    id_order = meta.get("id_order")

    print(f"Loading manga dataset from {data_path}...", flush=True)
    manga_data = _load_manga_json(data_path)

    print(f"Loading FAISS index from {INDEX_FILE}...", flush=True)
    index = faiss.read_index(INDEX_FILE)

    print(f"Loading SentenceTransformer model '{active_model_name}'...", flush=True)
    model = SentenceTransformer(active_model_name)

    loaded_engine = MangaSearchEngine(
        raw_data=manga_data,
        index=index,
        model=model,
        model_name=active_model_name,
        id_order=id_order,
    )
    print(
        f"ComicSurge engine ready: {loaded_engine.total_entries} titles | "
        f"FAISS vectors={index.ntotal} | model={active_model_name}",
        flush=True,
    )
    return loaded_engine


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global engine
    engine = load_engine()
    yield
    engine = None


app = FastAPI(title="ComicSurge Manga Recommender API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials="*" not in CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_engine() -> MangaSearchEngine:
    if engine is None:
        raise HTTPException(status_code=503, detail="Search engine is still initializing.")
    return engine


class FilterFields(BaseModel):
    show_adult: bool = False
    min_score: float = 0.0
    genres: Optional[list[str]] = None
    exclude_genres: Optional[list[str]] = None
    statuses: Optional[list[str]] = None
    formats: Optional[list[str]] = None
    origin: Optional[str] = None
    min_anilist_score: Optional[float] = None
    year_min: Optional[int] = None
    year_max: Optional[int] = None
    min_chapters: Optional[int] = None
    max_chapters: Optional[int] = None
    exclude_ids: Optional[list[int]] = None
    sort: str = "relevance"
    offset: int = Field(default=0, ge=0)
    limit: int = Field(default=24, ge=1, le=60)


class QueryRequest(FilterFields):
    query: str = ""


class SimilarRequest(FilterFields):
    manga_id: Optional[int] = None
    title: Optional[str] = None


class BlendRequest(FilterFields):
    positive_ids: list[int] = Field(default_factory=list)
    negative_ids: Optional[list[int]] = None
    query: Optional[str] = None


class FeedbackRequest(BaseModel):
    manga_id: int
    feedback: str


def _extract_filter_kwargs(req: FilterFields) -> dict:
    return {
        "show_adult": req.show_adult,
        "min_score": req.min_score,
        "genres": req.genres,
        "exclude_genres": req.exclude_genres,
        "statuses": req.statuses,
        "formats": req.formats,
        "origin": req.origin,
        "min_anilist_score": req.min_anilist_score,
        "year_min": req.year_min,
        "year_max": req.year_max,
        "min_chapters": req.min_chapters,
        "max_chapters": req.max_chapters,
        "exclude_ids": req.exclude_ids,
        "sort": req.sort,
        "offset": req.offset,
        "limit": req.limit,
    }


@app.get("/health")
def health():
    eng = engine
    return {
        "status": "ok" if eng is not None else "loading",
        "titles": eng.total_entries if eng is not None else 0,
        "model": active_model_name,
    }


@app.get("/filters")
def filters():
    return get_engine().get_filters()


@app.get("/autocomplete")
def autocomplete(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=8, ge=1, le=20),
    show_adult: bool = Query(default=False),
):
    suggestions = get_engine().autocomplete(q, limit=limit, show_adult=show_adult)
    return {"suggestions": suggestions}


@app.get("/discover")
def discover(
    show_adult: bool = Query(default=False),
    limit: int = Query(default=12, ge=1, le=30),
):
    return get_engine().discover(show_adult=show_adult, limit=limit)


@app.get("/random")
def random_manga(
    show_adult: bool = Query(default=False),
    genre: Optional[str] = Query(default=None),
    min_score: Optional[float] = Query(default=70.0),
    origin: Optional[str] = Query(default=None),
):
    result = get_engine().get_random(
        show_adult=show_adult,
        genre=genre,
        min_score=min_score,
        origin=origin,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="No manga matched the current random filters.")
    return {"manga": result}


@app.get("/manga/{manga_id}")
def manga_detail(manga_id: int, show_adult: bool = Query(default=False)):
    detail = get_engine().get_manga_detail(manga_id, show_adult=show_adult)
    if detail is None:
        raise HTTPException(status_code=404, detail="Manga not found.")
    return detail


@app.post("/recommend")
def recommend(req: QueryRequest):
    return get_engine().recommend(req.query, **_extract_filter_kwargs(req))


@app.post("/similar")
def similar(req: SimilarRequest):
    if req.manga_id is None and not (req.title or "").strip():
        raise HTTPException(status_code=400, detail="Either manga_id or title must be provided.")
    res = get_engine().similar(
        manga_id=req.manga_id,
        title=req.title,
        **_extract_filter_kwargs(req),
    )
    if "error" in res:
        raise HTTPException(status_code=404, detail=res["error"])
    return res


@app.post("/blend")
def blend(req: BlendRequest):
    res = get_engine().blend(
        positive_ids=req.positive_ids,
        negative_ids=req.negative_ids,
        query=req.query,
        **_extract_filter_kwargs(req),
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res


@app.post("/feedback")
def feedback(req: FeedbackRequest):
    payload = req.model_dump()
    payload["timestamp"] = datetime.now(timezone.utc).isoformat()
    with open(FEEDBACK_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(payload) + "\n")
    return {"status": "recorded", "data": payload}
