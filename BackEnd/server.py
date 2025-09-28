import os
import json
import requests
import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from fastapi import FastAPI
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

INDEX_FILE = "manga_index.faiss"
DATA_FILE = "anilist_manga.json"

INDEX_URL = os.environ.get("INDEX_URL")
DATA_URL = os.environ.get("DATA_URL")

if not INDEX_URL or not DATA_URL:
    print("Error: INDEX_URL and DATA_URL environment variables must be set.")
    exit(1)

def download_if_missing(filename, url):
    if not os.path.exists(filename):
        r = requests.get(url, stream=True)
        r.raise_for_status()
        with open(filename, "wb") as f:
            for chunk in r.iter_content(chunk_size=8192):
                f.write(chunk)

download_if_missing(INDEX_FILE, INDEX_URL)
download_if_missing(DATA_FILE, DATA_URL)

with open(DATA_FILE, "r", encoding="utf-8") as f:
    manga_data = json.load(f)

id_to_entry = {i: v for i, v in enumerate(manga_data.values())}

index = faiss.read_index(INDEX_FILE)
model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

app = FastAPI(title="Manga Recommender API")

class QueryRequest(BaseModel):
    query: str
    show_adult: bool = False
    min_score: float = 50.0

class SimilarRequest(BaseModel):
    title: str
    show_adult: bool = False
    min_score: float = 50.0

class FeedbackRequest(BaseModel):
    manga_id: int
    feedback: str

def compute_similarity(q_vec, entry):
    desc = entry.get("description", "")
    if not desc:
        return 0.0
    e_vec = model.encode([desc], normalize_embeddings=True)
    sim = float(np.dot(q_vec, e_vec.T))
    sim_score = (sim + 1) / 2 * 100
    return sim_score

def suggest(query, show_adult=False, min_score=40):
    q_vec = model.encode([query], normalize_embeddings=True)
    q_vec = np.array(q_vec, dtype=np.float32)
    D, I = index.search(q_vec, 300)
    results = []
    seen_ids = set()
    for idx in I[0]:
        entry = id_to_entry.get(idx)
        if not entry:
            continue
        if not show_adult and entry.get("isAdult", False):
            continue
        if entry["id"] in seen_ids:
            continue
        sim_score = compute_similarity(q_vec, entry)
        if sim_score < min_score:
            continue
        cover_url = entry["image"].replace("medium", "large") if entry.get("image") else None
        results.append({
            "id": entry["id"],
            "title": entry["titles"]["preferred"],
            "score": round(sim_score, 2),
            "url": f"https://anilist.co/manga/{entry['id']}",
            "cover": cover_url,
            "desc": entry.get("description", "No description")
        })
        seen_ids.add(entry["id"])
    results.sort(key=lambda r: r["score"], reverse=True)
    return results

def find_by_title(title):
    for idx, entry in id_to_entry.items():
        titles = [
            entry["titles"].get("preferred"),
            entry["titles"].get("romaji"),
            entry["titles"].get("english"),
            entry["titles"].get("native")
        ]
        synonyms = entry["titles"].get("synonyms", [])
        all_names = [t for t in titles if t] + synonyms
        if any(title.lower() == str(name).lower() for name in all_names):
            return idx, entry
    return None, None

@app.post("/recommend")
def recommend(req: QueryRequest):
    results = suggest(req.query, req.show_adult, req.min_score)
    return {"results": results}

@app.post("/similar")
def similar(req: SimilarRequest):
    idx, entry = find_by_title(req.title)
    if idx is None:
        return {"error": "Title not found"}
    results = suggest(entry.get("description", ""), req.show_adult, req.min_score)
    results = [r for r in results if r["id"] != entry["id"]]
    cover_url = entry["image"].replace("medium", "large") if entry.get("image") else None
    return {
        "base": {
            "id": entry["id"],
            "title": entry["titles"]["preferred"],
            "cover": cover_url
        },
        "results": results
    }

@app.post("/feedback")
def feedback(req: FeedbackRequest):
    with open("feedback_log.json", "a", encoding="utf-8") as f:
        f.write(json.dumps(req.dict()) + "\n")
    return {"status": "recorded", "data": req.dict()}