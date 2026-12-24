import argparse
import gzip
import html
import json
import os
import re
import faiss
import numpy as np
from tqdm import tqdm
from sentence_transformers import SentenceTransformer

DEFAULT_DATA_FILE = "anilist_manga.json.gz"
DEFAULT_INDEX_FILE = "manga_index.faiss"
DEFAULT_META_FILE = "index_meta.json"
DEFAULT_MODEL = os.environ.get("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")

_TAG_RE = re.compile(r"<[^>]+>")
_BR_RE = re.compile(r"<br\s*/?>", re.IGNORECASE)
_SOURCE_RE = re.compile(r"\s*\(Source:[^)]*\)\s*$", re.IGNORECASE)
_WS_RE = re.compile(r"\s+")

ORIGIN_LABELS = {
    "JP": "Manga",
    "KR": "Manhwa",
    "CN": "Manhua",
    "TW": "Manhua",
}


def load_json_auto(path):
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            return json.load(f)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def clean_text(text):
    if not text:
        return ""
    cleaned = _BR_RE.sub(" ", str(text))
    cleaned = _TAG_RE.sub("", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = _SOURCE_RE.sub("", cleaned)
    return _WS_RE.sub(" ", cleaned).strip()


def derive_origin_label(entry):
    fmt = (entry.get("format") or "").upper()
    country = (entry.get("countryOfOrigin") or "").upper()
    if fmt == "ONE_SHOT":
        return "One-shot"
    if fmt == "NOVEL":
        return "Light Novel"
    if country in ORIGIN_LABELS:
        return ORIGIN_LABELS[country]
    if fmt == "MANGA":
        return "Manga"
    return fmt.title() if fmt else "Manga"


def build_embedding_text(entry):
    """Build a rich structured document for stronger semantic retrieval."""
    parts = []

    titles_obj = entry.get("titles") or {}
    preferred = titles_obj.get("preferred") or ""
    english = titles_obj.get("english") or ""
    romaji = titles_obj.get("romaji") or ""
    synonyms = titles_obj.get("synonyms") or []

    unique_titles = []
    seen_lower = set()
    for t in [preferred, english, romaji, *synonyms[:4]]:
        if not t:
            continue
        t_clean = str(t).strip()
        if t_clean and t_clean.lower() not in seen_lower:
            seen_lower.add(t_clean.lower())
            unique_titles.append(t_clean)

    if unique_titles:
        parts.append(f"Title: {' | '.join(unique_titles)}")

    origin_label = derive_origin_label(entry)
    parts.append(f"Type: {origin_label}")

    genres = [str(g).strip() for g in (entry.get("genres") or []) if g]
    if genres:
        parts.append(f"Genres: {', '.join(genres)}")

    raw_tags = entry.get("tags") or []
    good_tags = []
    for tag in raw_tags:
        if isinstance(tag, dict):
            if tag.get("isMediaSpoiler") or tag.get("isGeneralSpoiler"):
                continue
            rank = tag.get("rank") or 0
            name = tag.get("name")
            if name and rank >= 45:
                good_tags.append((rank, str(name).strip()))
        elif isinstance(tag, str) and tag.strip():
            good_tags.append((100, tag.strip()))

    if good_tags:
        good_tags.sort(key=lambda x: x[0], reverse=True)
        tag_names = [name for _, name in good_tags[:12]]
        parts.append(f"Themes & Tags: {', '.join(tag_names)}")

    staff_names = []
    for s in entry.get("staff") or []:
        if isinstance(s, dict):
            role = (s.get("role") or "").lower()
            name = s.get("name")
            if name and ("story" in role or "art" in role or "original" in role or not role):
                if name not in staff_names:
                    staff_names.append(name)
        elif isinstance(s, str) and s.strip() and s.strip() not in staff_names:
            staff_names.append(s.strip())
    if staff_names:
        parts.append(f"Creators: {', '.join(staff_names[:3])}")

    desc = clean_text(entry.get("description") or "")
    if desc and desc.lower() != "no description":
        if len(desc) > 1000:
            desc = desc[:1000].rsplit(" ", 1)[0]
        parts.append(f"Synopsis: {desc}")

    return "\n".join(parts)


def detect_device_and_batch_size(batch_size_arg):
    device = "cpu"
    use_fp16 = False
    try:
        import torch
        if torch.cuda.is_available():
            device = "cuda"
            use_fp16 = True
    except ImportError:
        pass

    batch_size = batch_size_arg if batch_size_arg and batch_size_arg > 0 else (256 if device == "cuda" else 64)
    return device, batch_size, use_fp16


def build_index(
    data_file=DEFAULT_DATA_FILE,
    index_file=DEFAULT_INDEX_FILE,
    meta_file=DEFAULT_META_FILE,
    model_name=DEFAULT_MODEL,
    batch_size_arg=0,
    quantize="fp16",
):
    print(f"📖 Loading dataset from {data_file}...", flush=True)
    manga_data = load_json_auto(data_file)

    entries = []
    seen_ids = set()
    for entry in manga_data.values():
        if not isinstance(entry, dict) or entry.get("id") is None:
            continue
        mid = int(entry["id"])
        if mid in seen_ids:
            continue
        seen_ids.add(mid)
        entries.append(entry)

    if not entries:
        raise ValueError("No valid manga entries found in dataset.")

    print(f"🧾 Preparing rich embedding text for {len(entries)} unique titles...", flush=True)
    documents = [build_embedding_text(e) for e in entries]

    device, batch_size, use_fp16 = detect_device_and_batch_size(batch_size_arg)
    print(f"🧠 Loading '{model_name}' on device='{device}' (fp16={use_fp16}, batch_size={batch_size})...", flush=True)
    model_kwargs = {}
    if use_fp16:
        try:
            import torch
            model_kwargs["torch_dtype"] = torch.float16
        except ImportError:
            pass

    try:
        model = SentenceTransformer(model_name, device=device, model_kwargs=model_kwargs)
    except TypeError:
        model = SentenceTransformer(model_name, device=device)

    embeddings = []
    for i in tqdm(range(0, len(documents), batch_size), desc="Encoding", unit="batch"):
        batch = documents[i:i + batch_size]
        batch_embeddings = model.encode(
            batch,
            batch_size=batch_size,
            normalize_embeddings=True,
            show_progress_bar=False,
        )
        embeddings.append(np.asarray(batch_embeddings, dtype=np.float32))

    embeddings = np.vstack(embeddings).astype(np.float32)
    dim = int(embeddings.shape[1])

    quantize_mode = (quantize or "fp16").lower()
    if quantize_mode == "fp16":
        print(f"📦 Building FP16 IndexScalarQuantizer ({len(embeddings)} x {dim})...", flush=True)
        index = faiss.IndexScalarQuantizer(dim, faiss.ScalarQuantizer.QT_fp16, faiss.METRIC_INNER_PRODUCT)
        index.train(embeddings)
        index.add(embeddings)
    else:
        print(f"📦 Building flat float32 IndexFlatIP ({len(embeddings)} x {dim})...", flush=True)
        index = faiss.IndexFlatIP(dim)
        index.add(embeddings)

    faiss.write_index(index, index_file)

    meta = {
        "model_name": model_name,
        "dimension": dim,
        "count": int(index.ntotal),
        "quantize": quantize_mode,
        "id_order": [int(e["id"]) for e in entries],
    }
    meta_tmp = f"{meta_file}.tmp"
    with open(meta_tmp, "w", encoding="utf-8") as f:
        json.dump(meta, f, separators=(",", ":"))
    os.replace(meta_tmp, meta_file)

    idx_mb = os.path.getsize(index_file) / (1024 * 1024)
    print(f"✅ Index saved to {index_file} ({index.ntotal} vectors, {dim}-dim, {quantize_mode}, {idx_mb:.2f} MB).", flush=True)
    print(f"✅ Metadata saved to {meta_file} (model={model_name}).", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build ComicSurge FAISS index with rich metadata embeddings")
    parser.add_argument("--data", type=str, default=DEFAULT_DATA_FILE, help="Input .json or .json.gz path")
    parser.add_argument("--index", type=str, default=DEFAULT_INDEX_FILE, help="Output FAISS index path")
    parser.add_argument("--meta", type=str, default=DEFAULT_META_FILE, help="Output index metadata JSON path")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help="SentenceTransformer model name")
    parser.add_argument("--batchSize", type=int, default=0, help="Batch size (0 = auto: 256 GPU / 64 CPU)")
    parser.add_argument("--quantize", type=str, choices=["fp16", "flat"], default="fp16", help="Index quantization mode")
    args = parser.parse_args()

    build_index(
        data_file=args.data,
        index_file=args.index,
        meta_file=args.meta,
        model_name=args.model,
        batch_size_arg=args.batchSize,
        quantize=args.quantize,
    )
