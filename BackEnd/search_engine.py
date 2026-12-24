from __future__ import annotations

import html
import math
import random
import re
from collections import OrderedDict
from difflib import SequenceMatcher
from typing import Any, Optional

import numpy as np

try:
    from rank_bm25 import BM25Okapi as _BM25Okapi
except ImportError:
    _BM25Okapi = None

try:
    from rapidfuzz import fuzz as _rapidfuzz_fuzz
except ImportError:
    _rapidfuzz_fuzz = None


BGE_QUERY_PREFIX = "Represent this sentence for searching relevant passages: "

_TAG_RE = re.compile(r"<[^>]+>")
_BR_RE = re.compile(r"<br\s*/?>", re.IGNORECASE)
_SOURCE_RE = re.compile(r"\s*\(Source:[^)]*\)\s*$", re.IGNORECASE)
_NORM_SPACE_RE = re.compile(r"[\s\-_:/|,.!?'\"()\[\]{}]+")
_TOKEN_RE = re.compile(r"[a-z0-9]+")

ORIGIN_LABELS = {
    "JP": "Manga",
    "KR": "Manhwa",
    "CN": "Manhua",
    "TW": "Manhua",
}

MOOD_PRESETS: list[dict[str, Any]] = [
    {
        "id": "dark-revenge",
        "label": "Dark Fantasy & Revenge",
        "description": "Gritty worlds, betrayal, and relentless protagonists",
        "query": "dark fantasy revenge gritty survival demons tragedy",
        "filters": {"genres": ["Action", "Fantasy"], "min_anilist_score": 70},
    },
    {
        "id": "cozy-sol",
        "label": "Cozy Slice of Life",
        "description": "Warm, comforting everyday stories to unwind with",
        "query": "wholesome cozy slice of life relaxing friendship heartwarming daily life",
        "filters": {"genres": ["Slice of Life"], "exclude_genres": ["Horror"]},
    },
    {
        "id": "mind-games",
        "label": "Psychological Mind Games",
        "description": "High-stakes strategy, twists, and moral ambiguity",
        "query": "psychological thriller mind games mystery strategy suspense outsmart",
        "filters": {"genres": ["Psychological"]},
    },
    {
        "id": "short-completed",
        "label": "Completed Under 100 Ch",
        "description": "Tight, finished stories you can binge in a weekend",
        "query": "compelling story great characters emotional journey",
        "filters": {"statuses": ["FINISHED"], "max_chapters": 100, "min_anilist_score": 75},
    },
    {
        "id": "progression-action",
        "label": "Progression & Action",
        "description": "Zero-to-hero growth, dungeons, leveling, and power systems",
        "query": "leveling system dungeon hunter tower overpowered protagonist martial arts",
        "filters": {"genres": ["Action"]},
    },
    {
        "id": "scifi-dystopia",
        "label": "Sci-Fi & Dystopia",
        "description": "Cyberpunk futures, space frontiers, and existential tech",
        "query": "science fiction dystopia cyberpunk future space artificial intelligence",
        "filters": {"genres": ["Sci-Fi"]},
    },
]


def clean_description(text: Optional[str]) -> str:
    if not text:
        return ""
    cleaned = _BR_RE.sub("\n", str(text))
    cleaned = _TAG_RE.sub("", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = cleaned.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = "\n".join(" ".join(line.split()) for line in cleaned.split("\n"))
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    cleaned = _SOURCE_RE.sub("", cleaned).strip()
    return cleaned


def normalize_title_key(text: Optional[str]) -> str:
    if not text:
        return ""
    return _NORM_SPACE_RE.sub("", str(text).lower()).strip()


def tokenize(text: Optional[str]) -> list[str]:
    if not text:
        return []
    return _TOKEN_RE.findall(str(text).lower())


def derive_cover_urls(entry: dict[str, Any]) -> tuple[str, str]:
    raw_large = entry.get("image") or ""
    raw_medium = entry.get("coverMedium") or ""

    if raw_large and not raw_medium:
        if "anilistcdn" in raw_large and "/cover/extraLarge/" in raw_large:
            raw_medium = raw_large.replace("/cover/extraLarge/", "/cover/medium/")
        elif "anilistcdn" in raw_large and "/cover/large/" in raw_large:
            raw_medium = raw_large.replace("/cover/large/", "/cover/medium/")
        else:
            raw_medium = raw_large

    if raw_medium and not raw_large:
        raw_large = raw_medium

    if raw_large and "anilistcdn" in raw_large and "/cover/medium/" in raw_large:
        raw_large = raw_large.replace("/cover/medium/", "/cover/large/")

    return raw_medium, raw_large


def derive_origin_label(fmt: Optional[str], country: Optional[str]) -> str:
    fmt_u = (fmt or "").upper()
    country_u = (country or "").upper()
    if fmt_u == "ONE_SHOT":
        return "One-Shot"
    if fmt_u == "NOVEL":
        return "Novel"
    if country_u in ORIGIN_LABELS:
        return ORIGIN_LABELS[country_u]
    return "Manga"


def normalize_entry(raw: dict[str, Any]) -> dict[str, Any]:
    """Normalize both legacy and enriched AniList manga records into one consistent shape."""
    titles_raw = raw.get("titles") or {}
    preferred = (
        titles_raw.get("preferred")
        or titles_raw.get("english")
        or titles_raw.get("romaji")
        or titles_raw.get("native")
        or "Untitled"
    )
    english = titles_raw.get("english")
    romaji = titles_raw.get("romaji")
    native = titles_raw.get("native")
    synonyms = [str(s).strip() for s in (titles_raw.get("synonyms") or []) if s]

    desc = clean_description(raw.get("description") or "")
    if desc.lower() == "no description":
        desc = ""

    cover_medium, cover_large = derive_cover_urls(raw)
    fmt = raw.get("format") or None
    country = raw.get("countryOfOrigin") or None
    origin_label = derive_origin_label(fmt, country)

    start_date = raw.get("startDate") or {}
    year = None
    if isinstance(start_date, dict) and start_date.get("year"):
        try:
            year = int(start_date["year"])
        except (ValueError, TypeError):
            year = None
    if year is None and raw.get("seasonYear"):
        try:
            year = int(raw["seasonYear"])
        except (ValueError, TypeError):
            year = None

    # Normalize tags (supports list[dict] or list[str])
    tags: list[dict[str, Any]] = []
    for t in raw.get("tags") or []:
        if isinstance(t, dict):
            if t.get("isMediaSpoiler") or t.get("isGeneralSpoiler"):
                continue
            name = str(t.get("name") or "").strip()
            if name:
                tags.append({"name": name, "rank": int(t.get("rank") or 0)})
        elif isinstance(t, str) and t.strip():
            tags.append({"name": t.strip(), "rank": 70})
    tags.sort(key=lambda x: x["rank"], reverse=True)
    tag_names = [t["name"] for t in tags]

    # Normalize authors/creators (supports enriched staff or legacy studios)
    authors: list[str] = []
    for s in raw.get("staff") or []:
        if isinstance(s, dict):
            name = str(s.get("name") or "").strip()
            if name and name not in authors:
                authors.append(name)
        elif isinstance(s, str) and s.strip() and s.strip() not in authors:
            authors.append(s.strip())
    if not authors:
        for st in raw.get("studios") or []:
            if st and str(st).strip() and str(st).strip() not in authors:
                authors.append(str(st).strip())

    # Normalize AniList community recommendations map {target_id: rating}
    rec_map: dict[int, int] = {}
    for rec in raw.get("recommendations") or []:
        if isinstance(rec, dict) and rec.get("id") is not None:
            try:
                rec_map[int(rec["id"])] = max(0, int(rec.get("rating") or 0))
            except (ValueError, TypeError):
                continue

    genres = [str(g).strip() for g in (raw.get("genres") or []) if g]
    anilist_score = raw.get("score")
    if anilist_score is not None:
        try:
            anilist_score = float(anilist_score)
        except (ValueError, TypeError):
            anilist_score = None

    popularity = int(raw.get("popularity") or 0)
    favourites = int(raw.get("favourites") or 0)
    trending = int(raw.get("trending") or 0)

    chapters = raw.get("chapters")
    volumes = raw.get("volumes")
    try:
        chapters = int(chapters) if chapters is not None else None
    except (ValueError, TypeError):
        chapters = None
    try:
        volumes = int(volumes) if volumes is not None else None
    except (ValueError, TypeError):
        volumes = None

    mid = int(raw["id"])
    return {
        "id": mid,
        "title": preferred,
        "titles": {
            "preferred": preferred,
            "english": english,
            "romaji": romaji,
            "native": native,
            "synonyms": synonyms,
        },
        "desc": desc or "No description available.",
        "raw_desc": desc,
        "url": f"https://anilist.co/manga/{mid}",
        "cover": cover_large,
        "cover_medium": cover_medium,
        "cover_large": cover_large,
        "banner_image": raw.get("bannerImage"),
        "color": raw.get("color"),
        "genres": genres,
        "genres_lower": {g.lower() for g in genres},
        "tags": tag_names,
        "tags_lower": {t.lower() for t in tag_names[:20]},
        "authors": authors,
        "recommendations": rec_map,
        "status": raw.get("status"),
        "format": fmt,
        "country": country,
        "origin": origin_label,
        "average_score": anilist_score,
        "popularity": popularity,
        "favourites": favourites,
        "trending": trending,
        "year": year,
        "chapters": chapters,
        "volumes": volumes,
        "is_adult": bool(raw.get("isAdult", False)),
    }


def _fuzzy_score(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    if _rapidfuzz_fuzz is not None:
        return float(_rapidfuzz_fuzz.WRatio(a, b))
    if a in b:
        ratio = len(a) / max(1, len(b))
        return 75.0 + 25.0 * ratio
    return SequenceMatcher(None, a, b).ratio() * 100.0


def _fuzzy_partial_score(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    if _rapidfuzz_fuzz is not None:
        return float(_rapidfuzz_fuzz.partial_ratio(a, b))
    if a in b:
        return 95.0
    if len(a) >= len(b):
        return SequenceMatcher(None, a, b).ratio() * 100.0
    return SequenceMatcher(None, a, b).ratio() * 100.0


class _SimpleBM25:
    """Tiny dependency-free BM25 fallback when rank_bm25 is not installed."""

    def __init__(self, corpus: list[list[str]], k1: float = 1.5, b: float = 0.75):
        self.corpus_size = len(corpus)
        self.k1 = k1
        self.b = b
        self.doc_len = [len(doc) for doc in corpus]
        self.avgdl = sum(self.doc_len) / max(1, self.corpus_size)
        self.doc_freqs: list[dict[str, int]] = []
        df: dict[str, int] = {}
        for doc in corpus:
            freq: dict[str, int] = {}
            for tok in doc:
                freq[tok] = freq.get(tok, 0) + 1
            self.doc_freqs.append(freq)
            for tok in freq:
                df[tok] = df.get(tok, 0) + 1
        self.idf = {
            tok: math.log((self.corpus_size - count + 0.5) / (count + 0.5) + 1.0)
            for tok, count in df.items()
        }

    def get_scores(self, query_tokens: list[str]) -> np.ndarray:
        scores = np.zeros(self.corpus_size, dtype=np.float32)
        if not query_tokens or self.corpus_size == 0:
            return scores
        for tok in query_tokens:
            idf = self.idf.get(tok)
            if idf is None:
                continue
            for idx, freq_map in enumerate(self.doc_freqs):
                tf = freq_map.get(tok)
                if not tf:
                    continue
                denom = tf + self.k1 * (1.0 - self.b + self.b * (self.doc_len[idx] / max(1e-6, self.avgdl)))
                scores[idx] += idf * ((tf * (self.k1 + 1.0)) / denom)
        return scores


class _LRUCache:
    def __init__(self, maxsize: int = 256):
        self.maxsize = maxsize
        self._data: OrderedDict[Any, Any] = OrderedDict()

    def get(self, key: Any, default: Any = None) -> Any:
        if key not in self._data:
            return default
        self._data.move_to_end(key)
        return self._data[key]

    def set(self, key: Any, value: Any) -> None:
        if key in self._data:
            self._data.move_to_end(key)
        self._data[key] = value
        while len(self._data) > self.maxsize:
            self._data.popitem(last=False)


class MangaSearchEngine:
    """High-speed hybrid semantic + BM25 + metadata manga search and discovery engine."""

    def __init__(
        self,
        raw_data: dict[str, Any] | list[dict[str, Any]],
        index: Any,
        model: Any,
        model_name: str = "sentence-transformers/all-MiniLM-L6-v2",
        id_order: Optional[list[int]] = None,
    ):
        self.index = index
        self.model = model
        self.model_name = model_name or ""
        self.is_bge = "bge" in self.model_name.lower()

        self._query_vec_cache = _LRUCache(maxsize=256)
        self._response_cache = _LRUCache(maxsize=128)

        # Normalize raw entries and align rows to FAISS index ordering
        raw_values = list(raw_data.values()) if isinstance(raw_data, dict) else list(raw_data)
        by_id: dict[int, dict[str, Any]] = {}
        ordered_entries: list[dict[str, Any]] = []

        for item in raw_values:
            if not isinstance(item, dict) or item.get("id") is None:
                continue
            norm = normalize_entry(item)
            mid = norm["id"]
            if mid not in by_id:
                by_id[mid] = norm
                ordered_entries.append(norm)

        if id_order:
            aligned = []
            seen = set()
            for mid in id_order:
                try:
                    int_id = int(mid)
                except (ValueError, TypeError):
                    continue
                if int_id in by_id and int_id not in seen:
                    aligned.append(by_id[int_id])
                    seen.add(int_id)
            self.entries = aligned
        else:
            # Backward compatibility with legacy indexes built over dict values order
            self.entries = ordered_entries

        self.total_entries = len(self.entries)
        self.manga_id_to_idx: dict[int, int] = {}
        self.exact_title_to_idx: dict[str, int] = {}
        self.autocomplete_items: list[dict[str, Any]] = []

        bm25_corpus: list[list[str]] = []
        genres_set: set[str] = set()
        tag_counts: dict[str, int] = {}
        formats_set: set[str] = set()
        statuses_set: set[str] = set()
        origins_set: set[str] = set()
        years: list[int] = []
        max_pop = 1

        for idx, entry in enumerate(self.entries):
            mid = entry["id"]
            self.manga_id_to_idx[mid] = idx
            max_pop = max(max_pop, entry["popularity"])

            titles = entry["titles"]
            raw_title_pairs: list[tuple[str, str]] = []
            for field in ("preferred", "english", "romaji", "native"):
                val = titles.get(field)
                if val:
                    raw_title_pairs.append((val, field))
            for syn in titles.get("synonyms") or []:
                if syn:
                    raw_title_pairs.append((syn, "synonym"))

            norm_titles: list[tuple[str, str, str]] = []
            seen_norm = set()
            for raw_t, field in raw_title_pairs:
                nt = normalize_title_key(raw_t)
                if not nt:
                    continue
                # Prefer higher-popularity entry if two manga share an exact alias
                existing_idx = self.exact_title_to_idx.get(nt)
                if existing_idx is None or entry["popularity"] > self.entries[existing_idx]["popularity"]:
                    self.exact_title_to_idx[nt] = idx
                if nt not in seen_norm:
                    seen_norm.add(nt)
                    norm_titles.append((raw_t, nt, field))

            pop_log = math.log1p(max(0, entry["popularity"]))
            self.autocomplete_items.append({
                "idx": idx,
                "id": mid,
                "title": entry["title"],
                "title_lower": entry["title"].lower(),
                "norm_titles": norm_titles,
                "pop_log": pop_log,
                "is_adult": entry["is_adult"],
            })

            # Build BM25 document with boosted title/genre/tag tokens
            doc_tokens: list[str] = []
            title_text = " ".join(t for t, _ in raw_title_pairs[:6])
            title_toks = tokenize(title_text)
            doc_tokens.extend(title_toks)
            doc_tokens.extend(title_toks)  # double weight titles
            genre_toks = tokenize(" ".join(entry["genres"]))
            doc_tokens.extend(genre_toks)
            doc_tokens.extend(genre_toks)
            doc_tokens.extend(tokenize(" ".join(entry["tags"][:15])))
            doc_tokens.extend(tokenize(" ".join(entry["authors"][:4])))
            doc_tokens.extend(tokenize(entry["origin"]))
            doc_tokens.extend(tokenize(entry["raw_desc"][:1500]))
            bm25_corpus.append(doc_tokens)

            for g in entry["genres"]:
                genres_set.add(g)
            for tag_name in entry["tags"][:15]:
                tag_counts[tag_name] = tag_counts.get(tag_name, 0) + 1
            if entry["format"]:
                formats_set.add(entry["format"])
            if entry["status"]:
                statuses_set.add(entry["status"])
            if entry["origin"]:
                origins_set.add(entry["origin"])
            if entry["year"]:
                years.append(entry["year"])

        self.max_pop_log = math.log1p(max_pop)
        # Sort autocomplete items by popularity desc so top matches surface immediately
        self.autocomplete_items.sort(key=lambda x: x["pop_log"], reverse=True)

        if bm25_corpus:
            if _BM25Okapi is not None:
                self.bm25 = _BM25Okapi(bm25_corpus)
            else:
                self.bm25 = _SimpleBM25(bm25_corpus)
        else:
            self.bm25 = None

        top_tags = [name for name, _ in sorted(tag_counts.items(), key=lambda x: x[1], reverse=True)[:40]]
        self.filter_metadata = {
            "genres": sorted(genres_set),
            "tags": top_tags,
            "formats": sorted(formats_set),
            "statuses": sorted(statuses_set),
            "origins": sorted(origins_set),
            "year_range": [min(years), max(years)] if years else [1950, 2026],
        }

        # Pre-sorted discovery lists (indices)
        all_indices = list(range(self.total_entries))
        self._trending_indices = sorted(
            all_indices,
            key=lambda i: (self.entries[i]["trending"], self.entries[i]["popularity"]),
            reverse=True,
        )
        pop_values = sorted(self.entries[i]["popularity"] for i in all_indices) if all_indices else [0]
        median_pop = pop_values[len(pop_values) // 2]
        q75_pop = pop_values[int(len(pop_values) * 0.75)]
        min_rated_pop = min(5000, max(50, median_pop))

        self._top_rated_indices = sorted(
            [
                i for i in all_indices
                if (self.entries[i]["average_score"] or 0) > 0
                and self.entries[i]["popularity"] >= min_rated_pop
            ],
            key=lambda i: (self.entries[i]["average_score"] or 0, self.entries[i]["popularity"]),
            reverse=True,
        )
        if not self._top_rated_indices:
            self._top_rated_indices = sorted(
                all_indices,
                key=lambda i: (self.entries[i]["average_score"] or 0, self.entries[i]["popularity"]),
                reverse=True,
            )

        hidden_ceiling = max(500, q75_pop)
        self._hidden_gem_indices = sorted(
            [
                i for i in all_indices
                if (self.entries[i]["average_score"] or 0) >= 75
                and 0 < self.entries[i]["popularity"] <= hidden_ceiling
            ],
            key=lambda i: (self.entries[i]["average_score"] or 0, -self.entries[i]["popularity"]),
            reverse=True,
        )
        self._short_completed_indices = sorted(
            [
                i for i in all_indices
                if (self.entries[i]["status"] or "").upper() == "FINISHED"
                and self.entries[i]["chapters"] is not None
                and 5 <= self.entries[i]["chapters"] <= 100
            ],
            key=lambda i: (self.entries[i]["average_score"] or 0, self.entries[i]["popularity"]),
            reverse=True,
        )

    def encode_query(self, query: str) -> np.ndarray:
        cleaned = query.strip()
        cached = self._query_vec_cache.get(cleaned)
        if cached is not None:
            return cached

        text_to_encode = f"{BGE_QUERY_PREFIX}{cleaned}" if self.is_bge else cleaned
        vec = self.model.encode([text_to_encode], normalize_embeddings=True)
        vec = np.asarray(vec, dtype=np.float32)
        if vec.ndim == 1:
            vec = vec.reshape(1, -1)
        norm = np.linalg.norm(vec, axis=1, keepdims=True)
        norm[norm == 0] = 1.0
        vec = vec / norm

        self._query_vec_cache.set(cleaned, vec)
        return vec

    def _reconstruct_vector(self, idx: int) -> Optional[np.ndarray]:
        if idx < 0 or idx >= self.total_entries:
            return None
        try:
            vec = self.index.reconstruct(int(idx))
            vec = np.asarray(vec, dtype=np.float32)
            if vec.ndim == 1:
                vec = vec.reshape(1, -1)
            norm = np.linalg.norm(vec, axis=1, keepdims=True)
            if norm[0, 0] > 0:
                vec = vec / norm
            return vec
        except Exception:
            entry = self.entries[idx]
            desc = entry["raw_desc"] or entry["title"]
            return self.encode_query(desc)

    def _serialize_card(self, entry: dict[str, Any], match_score: Optional[float] = None) -> dict[str, Any]:
        score_val = round(float(max(0.0, min(100.0, match_score))), 1) if match_score is not None else round(float(entry["average_score"] or 0), 1)
        return {
            "id": entry["id"],
            "title": entry["title"],
            "score": score_val,
            "matchScore": round(float(match_score), 1) if match_score is not None else None,
            "averageScore": entry["average_score"],
            "popularity": entry["popularity"],
            "favourites": entry["favourites"],
            "url": entry["url"],
            "cover": entry["cover_medium"] or entry["cover_large"],
            "coverLarge": entry["cover_large"] or entry["cover_medium"],
            "bannerImage": entry["banner_image"],
            "color": entry["color"],
            "desc": entry["desc"],
            "genres": entry["genres"],
            "tags": entry["tags"][:12],
            "authors": entry["authors"][:4],
            "status": entry["status"],
            "format": entry["format"],
            "origin": entry["origin"],
            "year": entry["year"],
            "chapters": entry["chapters"],
            "volumes": entry["volumes"],
            "isAdult": entry["is_adult"],
            "altTitle": entry["titles"].get("english") if entry["titles"].get("english") != entry["title"] else entry["titles"].get("romaji"),
        }

    def _matches_filters(
        self,
        entry: dict[str, Any],
        *,
        show_adult: bool = False,
        genres: Optional[list[str]] = None,
        exclude_genres: Optional[list[str]] = None,
        statuses: Optional[list[str]] = None,
        formats: Optional[list[str]] = None,
        origin: Optional[str] = None,
        min_anilist_score: Optional[float] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        min_chapters: Optional[int] = None,
        max_chapters: Optional[int] = None,
        exclude_ids: Optional[set[int]] = None,
    ) -> bool:
        if not show_adult and entry["is_adult"]:
            return False
        if exclude_ids and entry["id"] in exclude_ids:
            return False
        if genres:
            entry_genres = entry["genres_lower"]
            if not all(g.lower() in entry_genres for g in genres if g):
                return False
        if exclude_genres:
            entry_genres = entry["genres_lower"]
            if any(g.lower() in entry_genres for g in exclude_genres if g):
                return False
        if statuses:
            allowed_statuses = {s.upper() for s in statuses if s}
            if (entry["status"] or "").upper() not in allowed_statuses:
                return False
        if formats:
            allowed_formats = {f.upper() for f in formats if f}
            if (entry["format"] or "").upper() not in allowed_formats:
                return False
        if origin and origin.strip().lower() not in ("all", ""):
            origin_l = origin.strip().lower()
            if entry["origin"].lower() != origin_l and (entry["format"] or "").lower() != origin_l:
                return False
        if min_anilist_score is not None and min_anilist_score > 0:
            if (entry["average_score"] or 0) < min_anilist_score:
                return False
        if year_min is not None:
            if entry["year"] is None or entry["year"] < year_min:
                return False
        if year_max is not None:
            if entry["year"] is None or entry["year"] > year_max:
                return False
        if min_chapters is not None:
            if entry["chapters"] is None or entry["chapters"] < min_chapters:
                return False
        if max_chapters is not None:
            if entry["chapters"] is None or entry["chapters"] > max_chapters:
                return False
        return True

    def _sort_scored(self, items: list[tuple[int, float]], sort: str) -> list[tuple[int, float]]:
        sort_key = (sort or "relevance").lower()
        if sort_key == "score":
            items.sort(key=lambda pair: (self.entries[pair[0]]["average_score"] or 0, pair[1]), reverse=True)
        elif sort_key == "popularity":
            items.sort(key=lambda pair: (self.entries[pair[0]]["popularity"], pair[1]), reverse=True)
        elif sort_key == "newest":
            items.sort(key=lambda pair: (self.entries[pair[0]]["year"] or 0, pair[1]), reverse=True)
        else:
            items.sort(key=lambda pair: (pair[1], self.entries[pair[0]]["popularity"]), reverse=True)
        return items

    def _quality_prior(self, entry: dict[str, Any]) -> float:
        score_norm = (entry["average_score"] or 65.0) / 100.0
        pop_norm = math.log1p(max(0, entry["popularity"])) / max(1e-6, self.max_pop_log)
        return 0.6 * score_norm + 0.4 * pop_norm

    def _cosine_to_pct(self, cos_sim: float) -> float:
        return max(0.0, min(100.0, (float(cos_sim) + 1.0) / 2.0 * 100.0))

    def _title_match_boost(self, norm_query: str, entry: dict[str, Any]) -> float:
        if not norm_query or len(norm_query) < 2:
            return 0.0
        titles = entry["titles"]
        candidates = [
            titles.get("preferred"),
            titles.get("english"),
            titles.get("romaji"),
            titles.get("native"),
            *(titles.get("synonyms") or [])[:6],
        ]
        best = 0.0
        for cand in candidates:
            nc = normalize_title_key(cand)
            if not nc:
                continue
            if nc == norm_query:
                return 1.0
            if nc.startswith(norm_query):
                best = max(best, 0.72)
            elif norm_query in nc and len(norm_query) >= 3:
                best = max(best, 0.48)
        return best

    def _jaccard_metadata(self, base: dict[str, Any], other: dict[str, Any]) -> float:
        g1, g2 = base["genres_lower"], other["genres_lower"]
        genre_sim = (len(g1 & g2) / len(g1 | g2)) if (g1 or g2) else 0.0

        t1, t2 = base["tags_lower"], other["tags_lower"]
        tag_sim = (len(t1 & t2) / len(t1 | t2)) if (t1 or t2) else 0.0

        if (t1 or t2):
            return 0.5 * genre_sim + 0.5 * tag_sim
        return genre_sim

    def find_entry_index(self, manga_id: Optional[int] = None, title: Optional[str] = None) -> Optional[int]:
        if manga_id is not None:
            idx = self.manga_id_to_idx.get(int(manga_id))
            if idx is not None:
                return idx
        if not title:
            return None
        norm_q = normalize_title_key(title)
        if not norm_q:
            return None

        # O(1) exact normalized match
        exact_idx = self.exact_title_to_idx.get(norm_q)
        if exact_idx is not None:
            return exact_idx

        # Fuzzy fallback
        best_idx = None
        best_score = 0.0
        for item in self.autocomplete_items:
            for _, nt, _ in item["norm_titles"]:
                if nt.startswith(norm_q):
                    sc = 92.0 + item["pop_log"] * 0.4
                elif norm_q in nt:
                    sc = 84.0 + item["pop_log"] * 0.4
                else:
                    sc = _fuzzy_score(norm_q, nt)
                if sc > best_score:
                    best_score = sc
                    best_idx = item["idx"]
        if best_score >= 70.0:
            return best_idx
        return None

    def recommend(
        self,
        query: str,
        *,
        show_adult: bool = False,
        min_score: float = 0.0,
        genres: Optional[list[str]] = None,
        exclude_genres: Optional[list[str]] = None,
        statuses: Optional[list[str]] = None,
        formats: Optional[list[str]] = None,
        origin: Optional[str] = None,
        min_anilist_score: Optional[float] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        min_chapters: Optional[int] = None,
        max_chapters: Optional[int] = None,
        exclude_ids: Optional[list[int]] = None,
        sort: str = "relevance",
        offset: int = 0,
        limit: int = 24,
    ) -> dict[str, Any]:
        cleaned_query = (query or "").strip()
        if self.total_entries == 0:
            return {"results": [], "total": 0, "offset": offset, "limit": limit, "has_more": False}

        limit = max(1, min(60, int(limit or 24)))
        offset = max(0, int(offset or 0))
        exclude_set = {int(x) for x in (exclude_ids or [])}

        # Filter-only browse mode when query is empty
        if not cleaned_query:
            filtered = [
                (i, float(self.entries[i]["average_score"] or 0))
                for i in range(self.total_entries)
                if self._matches_filters(
                    self.entries[i],
                    show_adult=show_adult,
                    genres=genres,
                    exclude_genres=exclude_genres,
                    statuses=statuses,
                    formats=formats,
                    origin=origin,
                    min_anilist_score=min_anilist_score,
                    year_min=year_min,
                    year_max=year_max,
                    min_chapters=min_chapters,
                    max_chapters=max_chapters,
                    exclude_ids=exclude_set,
                )
            ]
            sort_mode = sort if sort and sort != "relevance" else "popularity"
            self._sort_scored(filtered, sort_mode)
            total = len(filtered)
            page_items = filtered[offset:offset + limit]
            return {
                "results": [
                    self._serialize_card(self.entries[idx], match_score=None)
                    for idx, _ in page_items
                ],
                "total": total,
                "offset": offset,
                "limit": limit,
                "has_more": offset + limit < total,
            }

        cache_key = (
            "rec",
            cleaned_query.lower(),
            show_adult,
            round(float(min_score), 1),
            tuple(sorted(g.lower() for g in (genres or []))),
            tuple(sorted(g.lower() for g in (exclude_genres or []))),
            tuple(sorted(s.upper() for s in (statuses or []))),
            tuple(sorted(f.upper() for f in (formats or []))),
            (origin or "").lower(),
            min_anilist_score,
            year_min,
            year_max,
            min_chapters,
            max_chapters,
            (sort or "relevance").lower(),
        )
        ranked_all = self._response_cache.get(cache_key)
        if ranked_all is None:
            candidate_k = min(400, self.total_entries)
            rrf_k = 60.0

            # 1) Dense semantic search — use D[0] directly (NO re-encoding!)
            q_vec = self.encode_query(cleaned_query)
            D, I = self.index.search(q_vec, candidate_k)

            dense_sim_map: dict[int, float] = {}
            dense_rank_map: dict[int, int] = {}
            for rank_pos, (idx_raw, sim_raw) in enumerate(zip(I[0], D[0])):
                idx = int(idx_raw)
                if idx < 0 or idx >= self.total_entries:
                    continue
                dense_sim_map[idx] = float(sim_raw)
                dense_rank_map[idx] = rank_pos

            # 2) BM25 lexical search
            bm25_rank_map: dict[int, int] = {}
            q_tokens = tokenize(cleaned_query)
            if self.bm25 is not None and q_tokens:
                bm25_scores = np.asarray(self.bm25.get_scores(q_tokens), dtype=np.float32)
                positive_mask = bm25_scores > 0
                if np.any(positive_mask):
                    pos_indices = np.where(positive_mask)[0]
                    if len(pos_indices) > candidate_k:
                        top_local = np.argpartition(bm25_scores[pos_indices], -candidate_k)[-candidate_k:]
                        pos_indices = pos_indices[top_local]
                    sorted_pos = pos_indices[np.argsort(bm25_scores[pos_indices])[::-1]]
                    for rank_pos, idx_raw in enumerate(sorted_pos):
                        bm25_rank_map[int(idx_raw)] = rank_pos

            # 3) Union candidates + ensure exact title matches are included
            norm_q = normalize_title_key(cleaned_query)
            candidate_indices = set(dense_rank_map.keys()) | set(bm25_rank_map.keys())
            exact_idx = self.exact_title_to_idx.get(norm_q)
            if exact_idx is not None:
                candidate_indices.add(exact_idx)

            # 4) RRF fusion + title boost + subtle quality tie-breaker
            scored_candidates: list[tuple[int, float]] = []
            max_rrf_theoretical = (1.0 / (rrf_k + 1.0)) + (1.0 / (rrf_k + 1.0))

            for idx in candidate_indices:
                entry = self.entries[idx]
                if not self._matches_filters(
                    entry,
                    show_adult=show_adult,
                    genres=genres,
                    exclude_genres=exclude_genres,
                    statuses=statuses,
                    formats=formats,
                    origin=origin,
                    min_anilist_score=min_anilist_score,
                    year_min=year_min,
                    year_max=year_max,
                    min_chapters=min_chapters,
                    max_chapters=max_chapters,
                ):
                    continue

                rrf_score = 0.0
                if idx in dense_rank_map:
                    rrf_score += 1.0 / (rrf_k + dense_rank_map[idx] + 1.0)
                if idx in bm25_rank_map:
                    rrf_score += 0.9 / (rrf_k + bm25_rank_map[idx] + 1.0)

                rrf_norm = min(1.0, rrf_score / max_rrf_theoretical)
                cos_norm = (dense_sim_map.get(idx, 0.0) + 1.0) / 2.0
                title_boost = self._title_match_boost(norm_q, entry)
                quality = self._quality_prior(entry)

                if title_boost >= 1.0:
                    match_pct = 100.0
                else:
                    blended = 0.50 * rrf_norm + 0.30 * cos_norm + 0.14 * title_boost + 0.06 * quality
                    match_pct = max(0.0, min(99.9, blended * 100.0))

                if match_pct < min_score:
                    continue

                scored_candidates.append((idx, match_pct))

            self._sort_scored(scored_candidates, sort)
            ranked_all = scored_candidates
            self._response_cache.set(cache_key, ranked_all)

        # Exclude IDs dynamically after cache lookup so client-side hiding/exclusions stay cache-friendly
        if exclude_set:
            filtered_ranked = [(idx, sc) for idx, sc in ranked_all if self.entries[idx]["id"] not in exclude_set]
        else:
            filtered_ranked = ranked_all

        total = len(filtered_ranked)
        page_slice = filtered_ranked[offset:offset + limit]
        return {
            "results": [
                self._serialize_card(self.entries[idx], match_score=sc)
                for idx, sc in page_slice
            ],
            "total": total,
            "offset": offset,
            "limit": limit,
            "has_more": offset + limit < total,
        }

    def similar(
        self,
        *,
        manga_id: Optional[int] = None,
        title: Optional[str] = None,
        show_adult: bool = False,
        min_score: float = 0.0,
        genres: Optional[list[str]] = None,
        exclude_genres: Optional[list[str]] = None,
        statuses: Optional[list[str]] = None,
        formats: Optional[list[str]] = None,
        origin: Optional[str] = None,
        min_anilist_score: Optional[float] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        min_chapters: Optional[int] = None,
        max_chapters: Optional[int] = None,
        exclude_ids: Optional[list[int]] = None,
        sort: str = "relevance",
        offset: int = 0,
        limit: int = 24,
    ) -> dict[str, Any]:
        base_idx = self.find_entry_index(manga_id=manga_id, title=title)
        if base_idx is None:
            return {"error": "Title not found"}

        limit = max(1, min(60, int(limit or 24)))
        offset = max(0, int(offset or 0))
        base_entry = self.entries[base_idx]
        exclude_set = {int(x) for x in (exclude_ids or [])}
        exclude_set.add(base_entry["id"])

        # ZERO transformer inference — reconstruct directly from FAISS
        base_vec = self._reconstruct_vector(base_idx)
        candidate_k = min(400, self.total_entries)
        D, I = self.index.search(base_vec, candidate_k)

        base_recs = base_entry["recommendations"]
        max_rec_rating = max(base_recs.values(), default=1) or 1

        scored: list[tuple[int, float]] = []
        seen = set()
        for idx_raw, sim_raw in zip(I[0], D[0]):
            idx = int(idx_raw)
            if idx < 0 or idx >= self.total_entries or idx in seen:
                continue
            seen.add(idx)
            entry = self.entries[idx]
            if not self._matches_filters(
                entry,
                show_adult=show_adult,
                genres=genres,
                exclude_genres=exclude_genres,
                statuses=statuses,
                formats=formats,
                origin=origin,
                min_anilist_score=min_anilist_score,
                year_min=year_min,
                year_max=year_max,
                min_chapters=min_chapters,
                max_chapters=max_chapters,
                exclude_ids=exclude_set,
            ):
                continue

            cos_norm = (float(sim_raw) + 1.0) / 2.0
            meta_sim = self._jaccard_metadata(base_entry, entry)
            rec_rating = base_recs.get(entry["id"], 0)
            rec_bonus = (min(1.0, rec_rating / max_rec_rating)) if rec_rating > 0 else 0.0
            format_compat = 1.0 if entry["origin"] == base_entry["origin"] else 0.4
            quality = self._quality_prior(entry)

            blended = (
                0.60 * cos_norm
                + 0.25 * meta_sim
                + 0.10 * rec_bonus
                + 0.05 * (0.5 * format_compat + 0.5 * quality)
            )
            match_pct = max(0.0, min(99.9, blended * 100.0))
            if match_pct < min_score:
                continue
            scored.append((idx, match_pct))

        self._sort_scored(scored, sort)
        total = len(scored)
        page_slice = scored[offset:offset + limit]
        base_card = self._serialize_card(base_entry, match_score=100.0)
        return {
            "base": base_card,
            "results": [
                self._serialize_card(self.entries[idx], match_score=sc)
                for idx, sc in page_slice
            ],
            "total": total,
            "offset": offset,
            "limit": limit,
            "has_more": offset + limit < total,
        }

    def blend(
        self,
        *,
        positive_ids: list[int],
        negative_ids: Optional[list[int]] = None,
        query: Optional[str] = None,
        show_adult: bool = False,
        min_score: float = 0.0,
        genres: Optional[list[str]] = None,
        exclude_genres: Optional[list[str]] = None,
        statuses: Optional[list[str]] = None,
        formats: Optional[list[str]] = None,
        origin: Optional[str] = None,
        min_anilist_score: Optional[float] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        min_chapters: Optional[int] = None,
        max_chapters: Optional[int] = None,
        exclude_ids: Optional[list[int]] = None,
        sort: str = "relevance",
        offset: int = 0,
        limit: int = 24,
    ) -> dict[str, Any]:
        limit = max(1, min(60, int(limit or 24)))
        offset = max(0, int(offset or 0))

        pos_indices = []
        for mid in positive_ids or []:
            idx = self.manga_id_to_idx.get(int(mid))
            if idx is not None and idx not in pos_indices:
                pos_indices.append(idx)

        neg_indices = []
        for mid in negative_ids or []:
            idx = self.manga_id_to_idx.get(int(mid))
            if idx is not None and idx not in neg_indices and idx not in pos_indices:
                neg_indices.append(idx)

        cleaned_query = (query or "").strip()
        if not pos_indices and not cleaned_query:
            return {"error": "Provide at least one manga ID or a vibe query."}

        pos_vecs = [self._reconstruct_vector(i) for i in pos_indices]
        pos_vecs = [v for v in pos_vecs if v is not None]

        if pos_vecs:
            target_vec = np.mean(np.vstack(pos_vecs), axis=0, keepdims=True).astype(np.float32)
            norm = np.linalg.norm(target_vec, axis=1, keepdims=True)
            if norm[0, 0] > 0:
                target_vec /= norm
            if cleaned_query:
                q_vec = self.encode_query(cleaned_query)
                target_vec = 0.65 * target_vec + 0.35 * q_vec
        else:
            target_vec = self.encode_query(cleaned_query)

        if neg_indices:
            neg_vecs = [self._reconstruct_vector(i) for i in neg_indices]
            neg_vecs = [v for v in neg_vecs if v is not None]
            if neg_vecs:
                neg_mean = np.mean(np.vstack(neg_vecs), axis=0, keepdims=True).astype(np.float32)
                target_vec = target_vec - 0.35 * neg_mean

        norm = np.linalg.norm(target_vec, axis=1, keepdims=True)
        if norm[0, 0] > 0:
            target_vec /= norm

        # Aggregate shared genres & tags across positive seeds
        shared_genres: set[str] = set()
        shared_tags: set[str] = set()
        for idx in pos_indices:
            shared_genres |= self.entries[idx]["genres_lower"]
            shared_tags |= self.entries[idx]["tags_lower"]

        exclude_set = {int(x) for x in (exclude_ids or [])}
        exclude_set |= {int(self.entries[i]["id"]) for i in pos_indices}
        exclude_set |= {int(self.entries[i]["id"]) for i in neg_indices}

        candidate_k = min(400, self.total_entries)
        D, I = self.index.search(target_vec.astype(np.float32), candidate_k)

        scored: list[tuple[int, float]] = []
        seen = set()
        for idx_raw, sim_raw in zip(I[0], D[0]):
            idx = int(idx_raw)
            if idx < 0 or idx >= self.total_entries or idx in seen:
                continue
            seen.add(idx)
            entry = self.entries[idx]
            if not self._matches_filters(
                entry,
                show_adult=show_adult,
                genres=genres,
                exclude_genres=exclude_genres,
                statuses=statuses,
                formats=formats,
                origin=origin,
                min_anilist_score=min_anilist_score,
                year_min=year_min,
                year_max=year_max,
                min_chapters=min_chapters,
                max_chapters=max_chapters,
                exclude_ids=exclude_set,
            ):
                continue

            cos_norm = (float(sim_raw) + 1.0) / 2.0
            if shared_genres or shared_tags:
                g_overlap = len(shared_genres & entry["genres_lower"]) / max(1, len(entry["genres_lower"]))
                t_overlap = len(shared_tags & entry["tags_lower"]) / max(1, len(entry["tags_lower"])) if shared_tags else 0.0
                meta_boost = 0.55 * g_overlap + 0.45 * t_overlap
            else:
                meta_boost = 0.0
            quality = self._quality_prior(entry)

            blended = 0.68 * cos_norm + 0.22 * meta_boost + 0.10 * quality
            match_pct = max(0.0, min(99.9, blended * 100.0))
            if match_pct < min_score:
                continue
            scored.append((idx, match_pct))

        self._sort_scored(scored, sort)
        total = len(scored)
        page_slice = scored[offset:offset + limit]
        return {
            "seeds": [self._serialize_card(self.entries[i], match_score=100.0) for i in pos_indices],
            "results": [
                self._serialize_card(self.entries[idx], match_score=sc)
                for idx, sc in page_slice
            ],
            "total": total,
            "offset": offset,
            "limit": limit,
            "has_more": offset + limit < total,
        }

    def autocomplete(self, query: str, limit: int = 8, show_adult: bool = False) -> list[dict[str, Any]]:
        trimmed = (query or "").strip()
        if len(trimmed) < 2:
            return []
        limit = max(1, min(20, int(limit or 8)))
        norm_q = normalize_title_key(trimmed)
        if len(norm_q) < 2:
            return []

        scored: list[tuple[float, dict[str, Any], Optional[str]]] = []
        exact_prefix_found = 0

        for item in self.autocomplete_items:
            if not show_adult and item["is_adult"]:
                continue

            best_score = 0.0
            matched_on: Optional[str] = None
            entry_title = item["title"]

            for raw_t, nt, field in item["norm_titles"]:
                if nt == norm_q:
                    sc = 120.0
                elif nt.startswith(norm_q):
                    len_pen = min(10.0, (len(nt) - len(norm_q)) / 6.0)
                    sc = 100.0 - len_pen
                elif norm_q in nt:
                    pos_pen = min(12.0, nt.index(norm_q) / 4.0)
                    sc = 86.0 - pos_pen
                else:
                    sc = 0.0

                if sc > 0:
                    if field == "preferred":
                        sc += 4.0
                    elif field == "english":
                        sc += 2.5
                    if sc > best_score:
                        best_score = sc
                        matched_on = raw_t if raw_t != entry_title else None

            if best_score > 0:
                pop_boost = (item["pop_log"] / max(1e-6, self.max_pop_log)) * 8.0
                scored.append((best_score + pop_boost, self.entries[item["idx"]], matched_on))
                if best_score >= 95.0:
                    exact_prefix_found += 1

        # Fuzzy fallback when direct matches are sparse (typo tolerance!)
        if len(scored) < limit:
            seen_ids = {entry["id"] for _, entry, _ in scored}
            scan_cap = min(3000, len(self.autocomplete_items))
            for item in self.autocomplete_items[:scan_cap]:
                if not show_adult and item["is_adult"]:
                    continue
                entry = self.entries[item["idx"]]
                if entry["id"] in seen_ids:
                    continue
                best_fuzz = 0.0
                matched_on = None
                for raw_t, nt, _ in item["norm_titles"][:3]:
                    fz = _fuzzy_partial_score(norm_q, nt)
                    if fz > best_fuzz:
                        best_fuzz = fz
                        matched_on = raw_t if raw_t != entry["title"] else None
                if best_fuzz >= 72.0:
                    pop_boost = (item["pop_log"] / max(1e-6, self.max_pop_log)) * 6.0
                    scored.append((best_fuzz * 0.8 + pop_boost, entry, matched_on))

        scored.sort(key=lambda x: x[0], reverse=True)
        suggestions = []
        for _, entry, matched_on in scored[:limit]:
            suggestions.append({
                "id": entry["id"],
                "title": entry["title"],
                "cover": entry["cover_medium"] or entry["cover_large"],
                "year": entry["year"],
                "score": entry["average_score"],
                "format": entry["format"],
                "origin": entry["origin"],
                "matchedOn": matched_on,
            })
        return suggestions

    def discover(self, show_adult: bool = False, limit: int = 12) -> dict[str, Any]:
        limit = max(1, min(30, int(limit or 12)))

        def take(indices: list[int]) -> list[dict[str, Any]]:
            out = []
            for idx in indices:
                entry = self.entries[idx]
                if not show_adult and entry["is_adult"]:
                    continue
                out.append(self._serialize_card(entry, match_score=None))
                if len(out) >= limit:
                    break
            return out

        return {
            "trending": take(self._trending_indices),
            "top_rated": take(self._top_rated_indices),
            "hidden_gems": take(self._hidden_gem_indices),
            "short_completed": take(self._short_completed_indices),
            "presets": MOOD_PRESETS,
        }

    def get_manga_detail(self, manga_id: int, show_adult: bool = False) -> Optional[dict[str, Any]]:
        idx = self.manga_id_to_idx.get(int(manga_id))
        if idx is None:
            return None
        entry = self.entries[idx]
        detail = self._serialize_card(entry, match_score=None)
        detail["titles"] = entry["titles"]
        detail["similar"] = self.similar(
            manga_id=entry["id"],
            show_adult=show_adult,
            limit=6,
            offset=0,
        ).get("results", [])
        return detail

    def get_random(
        self,
        *,
        show_adult: bool = False,
        genre: Optional[str] = None,
        min_score: Optional[float] = 70.0,
        origin: Optional[str] = None,
    ) -> Optional[dict[str, Any]]:
        genres = [genre] if genre else None
        pool = [
            i for i in range(self.total_entries)
            if self._matches_filters(
                self.entries[i],
                show_adult=show_adult,
                genres=genres,
                origin=origin,
                min_anilist_score=min_score,
            )
        ]
        if not pool:
            pool = [
                i for i in range(self.total_entries)
                if self._matches_filters(self.entries[i], show_adult=show_adult, genres=genres, origin=origin)
            ]
        if not pool:
            return None
        chosen = self.entries[random.choice(pool)]
        return self._serialize_card(chosen, match_score=None)

    def get_filters(self) -> dict[str, Any]:
        return self.filter_metadata
