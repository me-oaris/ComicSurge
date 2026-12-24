import unittest
import numpy as np

try:
    import faiss
except ImportError:
    faiss = None

from search_engine import MangaSearchEngine


# 8-dim semantic concept space:
# [0] dark_fantasy, [1] action, [2] slice_of_life, [3] romance,
# [4] psychological, [5] scifi, [6] dungeon_leveling, [7] comedy
DIM = 8

CONCEPT_KEYWORDS = {
    "dark": 0, "fantasy": 0, "demon": 0, "revenge": 0, "sword": 0, "guts": 0, "berserk": 0,
    "action": 1, "battle": 1, "war": 1, "viking": 1, "martial": 1,
    "slice": 2, "cozy": 2, "life": 2, "cafe": 2, "school": 2, "healing": 2,
    "romance": 3, "love": 3, "couple": 3, "wholesome": 3,
    "psychological": 4, "mind": 4, "thriller": 4, "mystery": 4, "game": 4,
    "scifi": 5, "sci": 5, "cyberpunk": 5, "space": 5, "future": 5, "dystopia": 5,
    "dungeon": 6, "hunter": 6, "level": 6, "tower": 6, "system": 6, "manhwa": 6,
    "comedy": 7, "funny": 7, "parody": 7,
}


class FakeEncoder:
    def __init__(self):
        self.encode_calls = []

    def encode(self, texts, normalize_embeddings=True):
        self.encode_calls.extend(texts)
        vecs = np.zeros((len(texts), DIM), dtype=np.float32)
        for row, txt in enumerate(texts):
            low = txt.lower()
            for kw, dim_idx in CONCEPT_KEYWORDS.items():
                if kw in low:
                    vecs[row, dim_idx] += 1.0
            if np.linalg.norm(vecs[row]) == 0:
                vecs[row, 0] = 1.0
            if normalize_embeddings:
                vecs[row] /= np.linalg.norm(vecs[row])
        return vecs


class NumpyIPIndex:
    """Fallback IP index matching faiss.IndexFlatIP interface if faiss is absent."""

    def __init__(self, dim):
        self.dim = dim
        self.vecs = np.zeros((0, dim), dtype=np.float32)

    @property
    def ntotal(self):
        return int(self.vecs.shape[0])

    def add(self, mat):
        self.vecs = np.vstack([self.vecs, mat.astype(np.float32)])

    def search(self, q, k):
        k = min(k, self.ntotal)
        sims = q @ self.vecs.T
        order = np.argsort(-sims, axis=1)[:, :k]
        dists = np.take_along_axis(sims, order, axis=1)
        return dists.astype(np.float32), order.astype(np.int64)

    def reconstruct(self, idx):
        return self.vecs[int(idx)].copy()


def build_sample_dataset():
    return {
        "1": {
            "id": 1,
            "titles": {"preferred": "Berserk", "english": "Berserk", "romaji": "Berserk", "native": "ベルセルク", "synonyms": ["Kenpuu Denki"]},
            "description": "<b>Dark</b> fantasy revenge tale of Guts fighting demons.<br>(Source: AniList)",
            "genres": ["Action", "Drama", "Fantasy", "Horror"],
            "tags": [{"name": "Revenge", "rank": 92, "isMediaSpoiler": False}, {"name": "Dark Fantasy", "rank": 95, "isMediaSpoiler": False}],
            "status": "RELEASING",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 93,
            "popularity": 200000,
            "trending": 100,
            "startDate": {"year": 1989},
            "chapters": None,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/1.jpg",
            "recommendations": [{"id": 2, "rating": 120}, {"id": 3, "rating": 80}],
        },
        "2": {
            "id": 2,
            "titles": {"preferred": "Vinland Saga", "english": "Vinland Saga", "romaji": "Vinland Saga", "synonyms": []},
            "description": "Viking action and war turning into dark drama and redemption.",
            "genres": ["Action", "Adventure", "Drama"],
            "tags": [{"name": "Revenge", "rank": 85}, {"name": "Historical", "rank": 94}],
            "status": "RELEASING",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 90,
            "popularity": 160000,
            "trending": 90,
            "startDate": {"year": 2005},
            "chapters": 210,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/2.jpg",
            "recommendations": [{"id": 1, "rating": 100}],
        },
        "3": {
            "id": 3,
            "titles": {"preferred": "Claymore", "english": "Claymore", "romaji": "Claymore", "synonyms": []},
            "description": "Dark fantasy sword warriors hunting demon creatures.",
            "genres": ["Action", "Adventure", "Fantasy", "Horror"],
            "tags": [{"name": "Dark Fantasy", "rank": 90}],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 81,
            "popularity": 95000,
            "trending": 20,
            "startDate": {"year": 2001},
            "chapters": 155,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/3.jpg",
        },
        "4": {
            "id": 4,
            "titles": {"preferred": "Solo Leveling", "english": "Solo Leveling", "romaji": "Na Honjaman Level Up", "synonyms": ["Only I Level Up"]},
            "description": "Weak hunter enters a dungeon and gains a leveling system.",
            "genres": ["Action", "Adventure", "Fantasy"],
            "tags": [{"name": "Dungeon", "rank": 92}, {"name": "Leveling", "rank": 90}],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "KR",
            "score": 85,
            "popularity": 250000,
            "trending": 140,
            "startDate": {"year": 2018},
            "chapters": 200,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/4.jpg",
        },
        "5": {
            "id": 5,
            "titles": {"preferred": "Omniscient Reader", "english": "Omniscient Reader's Viewpoint", "romaji": "ORV", "synonyms": []},
            "description": "A dungeon system apocalypse game where a reader knows the future.",
            "genres": ["Action", "Adventure", "Fantasy"],
            "tags": [{"name": "Dungeon", "rank": 80}, {"name": "Survival", "rank": 85}],
            "status": "RELEASING",
            "format": "MANGA",
            "countryOfOrigin": "KR",
            "score": 88,
            "popularity": 180000,
            "trending": 130,
            "startDate": {"year": 2020},
            "chapters": 220,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/5.jpg",
        },
        "6": {
            "id": 6,
            "titles": {"preferred": "Yotsuba&!", "english": "Yotsuba&!", "romaji": "Yotsuba to!", "synonyms": []},
            "description": "Cozy wholesome slice of life comedy about a cheerful girl.",
            "genres": ["Comedy", "Slice of Life"],
            "tags": [{"name": "Iyashikei", "rank": 95}],
            "status": "RELEASING",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 88,
            "popularity": 90000,
            "trending": 15,
            "startDate": {"year": 2003},
            "chapters": 115,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/6.jpg",
        },
        "7": {
            "id": 7,
            "titles": {"preferred": "Quiet Cafe", "english": "Quiet Cafe", "romaji": "Quiet Cafe", "synonyms": []},
            "description": "Warm healing slice of life romance inside a tiny cafe.",
            "genres": ["Romance", "Slice of Life"],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 79,
            "popularity": 1500,
            "trending": 5,
            "startDate": {"year": 2021},
            "chapters": 32,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/7.jpg",
        },
        "8": {
            "id": 8,
            "titles": {"preferred": "Monster", "english": "Monster", "romaji": "Monster", "synonyms": []},
            "description": "Psychological thriller mystery about a surgeon chasing a killer.",
            "genres": ["Drama", "Mystery", "Psychological", "Thriller"],
            "tags": [{"name": "Conspiracy", "rank": 88}],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 92,
            "popularity": 140000,
            "trending": 35,
            "startDate": {"year": 1994},
            "chapters": 162,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/8.jpg",
        },
        "9": {
            "id": 9,
            "titles": {"preferred": "Blame!", "english": "Blame!", "romaji": "Blame!", "synonyms": []},
            "description": "Sci-fi cyberpunk dystopia future megastructure survival.",
            "genres": ["Action", "Drama", "Sci-Fi"],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 82,
            "popularity": 65000,
            "trending": 10,
            "startDate": {"year": 1997},
            "chapters": 66,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/9.jpg",
        },
        "10": {
            "id": 10,
            "titles": {"preferred": "Mature Dark Tale", "english": "Mature Dark Tale", "romaji": "Mature Dark Tale", "synonyms": []},
            "description": "Adult dark fantasy demon story.",
            "genres": ["Action", "Fantasy"],
            "status": "FINISHED",
            "format": "MANGA",
            "countryOfOrigin": "JP",
            "score": 76,
            "popularity": 8000,
            "trending": 2,
            "startDate": {"year": 2019},
            "chapters": 40,
            "isAdult": True,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/10.jpg",
        },
        # Legacy schema entry (missing tags, countryOfOrigin, recommendations, startDate)
        "11": {
            "id": 11,
            "titles": {"preferred": "Legacy Space Story", "english": None, "romaji": "Legacy Space Story", "synonyms": ["Space Gem"]},
            "description": "Sci-fi space future adventure.",
            "genres": ["Sci-Fi", "Adventure"],
            "status": "FINISHED",
            "format": "ONE_SHOT",
            "score": 78,
            "popularity": 2000,
            "isAdult": False,
            "image": "https://s4.anilist.co/file/anilistcdn/media/manga/cover/medium/11.jpg",
        },
    }


class TestMangaSearchEngine(unittest.TestCase):
    def setUp(self):
        self.encoder = FakeEncoder()
        self.raw_data = build_sample_dataset()
        entries = list(self.raw_data.values())
        vecs = self.encoder.encode([e["description"] for e in entries])
        self.index = faiss.IndexFlatIP(DIM) if faiss is not None else NumpyIPIndex(DIM)
        self.index.add(vecs)
        self.encoder.encode_calls.clear()

        self.engine = MangaSearchEngine(
            raw_data=self.raw_data,
            index=self.index,
            model=self.encoder,
            model_name="BAAI/bge-small-en-v1.5",
            id_order=[e["id"] for e in entries],
        )

    def test_recommend_does_not_reencode_candidates(self):
        res = self.engine.recommend("dark fantasy demon", show_adult=False, limit=5)
        # Only 1 query encode call — NEVER candidate descriptions!
        self.assertEqual(len(self.encoder.encode_calls), 1)
        self.assertTrue(self.encoder.encode_calls[0].startswith("Represent this sentence"))
        self.assertGreater(res["total"], 0)
        top_titles = [r["title"] for r in res["results"][:3]]
        self.assertIn("Berserk", top_titles)
        self.assertNotIn("Mature Dark Tale", [r["title"] for r in res["results"]])
        # HTML stripped cleanly
        berserk = next(r for r in res["results"] if r["id"] == 1)
        self.assertNotIn("<b>", berserk["desc"])
        self.assertNotIn("(Source:", berserk["desc"])

    def test_recommend_filters_sort_and_pagination(self):
        kr_only = self.engine.recommend("dungeon", origin="Manhwa", limit=10)
        self.assertTrue(all(r["origin"] == "Manhwa" for r in kr_only["results"]))
        self.assertEqual(kr_only["results"][0]["title"], "Solo Leveling")

        excluded = self.engine.recommend("action", exclude_genres=["Horror"], limit=20)
        for r in excluded["results"]:
            self.assertNotIn("Horror", r["genres"])

        adult_shown = self.engine.recommend("dark fantasy", show_adult=True, limit=20)
        self.assertIn(10, [r["id"] for r in adult_shown["results"]])

        page1 = self.engine.recommend("", sort="popularity", offset=0, limit=3)
        page2 = self.engine.recommend("", sort="popularity", offset=3, limit=3)
        self.assertEqual(len(page1["results"]), 3)
        self.assertTrue(page1["has_more"])
        self.assertTrue(set(r["id"] for r in page1["results"]).isdisjoint(r["id"] for r in page2["results"]))

    def test_similar_uses_reconstruct_zero_inference(self):
        res = self.engine.similar(manga_id=1, limit=5)
        self.assertEqual(len(self.encoder.encode_calls), 0)
        self.assertEqual(res["base"]["id"], 1)
        rec_ids = [r["id"] for r in res["results"]]
        self.assertNotIn(1, rec_ids)
        self.assertIn(3, rec_ids[:3])  # Claymore shares dark fantasy + rec bonus

    def test_similar_fuzzy_title_lookup(self):
        res = self.engine.similar(title="Bersrk", limit=4)
        self.assertNotIn("error", res)
        self.assertEqual(res["base"]["title"], "Berserk")

    def test_blend_positive_and_negative(self):
        res = self.engine.blend(positive_ids=[1, 3], negative_ids=[6], limit=5)
        self.assertEqual(len(self.encoder.encode_calls), 0)
        ids = [r["id"] for r in res["results"]]
        self.assertNotIn(1, ids)
        self.assertNotIn(3, ids)
        self.assertNotIn(6, ids)
        self.assertEqual(len(res["seeds"]), 2)

    def test_autocomplete_prefix_synonym_and_fuzzy(self):
        s1 = self.engine.autocomplete("solo", limit=5)
        self.assertGreater(len(s1), 0)
        self.assertEqual(s1[0]["id"], 4)

        s2 = self.engine.autocomplete("only i level", limit=5)
        self.assertEqual(s2[0]["id"], 4)
        self.assertEqual(s2[0]["matchedOn"], "Only I Level Up")

        s3 = self.engine.autocomplete("bersrk", limit=5)
        self.assertIn(1, [x["id"] for x in s3])

    def test_discover_detail_random_and_legacy_schema(self):
        disc = self.engine.discover(show_adult=False, limit=10)
        self.assertIn("trending", disc)
        self.assertIn("top_rated", disc)
        self.assertIn("hidden_gems", disc)
        self.assertIn("short_completed", disc)
        self.assertGreater(len(disc["presets"]), 0)
        self.assertIn(7, [m["id"] for m in disc["hidden_gems"]])

        detail = self.engine.get_manga_detail(11)
        self.assertIsNotNone(detail)
        self.assertEqual(detail["origin"], "One-Shot")
        self.assertIsInstance(detail["similar"], list)
        self.assertIn("/cover/large/", detail["coverLarge"])

        rnd = self.engine.get_random(show_adult=False, origin="Manhwa", min_score=70)
        self.assertIsNotNone(rnd)
        self.assertEqual(rnd["origin"], "Manhwa")

        flt = self.engine.get_filters()
        self.assertIn("Fantasy", flt["genres"])
        self.assertIn("Manhwa", flt["origins"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
