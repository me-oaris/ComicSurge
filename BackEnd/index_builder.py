import os
import json
import faiss
import numpy as np
from tqdm import tqdm
from sentence_transformers import SentenceTransformer

DATA_FILE = "anilist_manga.json"
INDEX_FILE = "manga_index.faiss"

with open(DATA_FILE, "r", encoding="utf-8") as f:
    manga_data = json.load(f)

entries = list(manga_data.values())
descriptions = [e.get("description") or "" for e in entries]

model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

embeddings = []
batch_size = 64

for i in tqdm(range(0, len(descriptions), batch_size), desc="Encoding", unit="batch"):
    batch = descriptions[i:i+batch_size]
    batch_embeddings = model.encode(batch, normalize_embeddings=True)
    embeddings.append(batch_embeddings)

embeddings = np.vstack(embeddings).astype(np.float32)

dim = embeddings.shape[1]
index = faiss.IndexFlatIP(dim)
index.add(embeddings)

faiss.write_index(index, INDEX_FILE)
print(f"✅ Index built and saved to {INDEX_FILE} with {index.ntotal} entries.")
