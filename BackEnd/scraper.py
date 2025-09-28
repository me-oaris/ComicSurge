import requests
import json
import os
import time
import argparse

ANILIST_API = "https://graphql.anilist.co"

QUERY_TEMPLATE = """
query($page:Int = 1, $type:MediaType) {{
  Page(page:$page, perPage:{per_page}) {{
    pageInfo {{
      total
      perPage
      currentPage
      lastPage
      hasNextPage
    }}
    media(type:$type, sort:[TRENDING_DESC, POPULARITY_DESC]) {{
      id
      title {{
        userPreferred
        romaji
        english
        native
      }}
      synonyms
      coverImage {{ large extraLarge color }}
      bannerImage
      description(asHtml: false)
      status(version: 2)
      type
      format
      averageScore
      popularity
      favourites
      genres
      isAdult
      season
      seasonYear
      startDate {{ year month day }}
      endDate {{ year month day }}
      chapters
      volumes
      episodes
      duration
      source
      studios(isMain: true) {{
        edges {{
          isMain
          node {{ id name }}
        }}
      }}
    }}
  }}
}}
"""

HEADERS = {"Content-Type": "application/json", "Accept": "application/json"}
SAVE_FILE = "anilist_manga.json"
STATE_FILE = "anilist_state.json"

LAST_REQUEST_TIME = 0
REQUEST_INTERVAL = 2.5


def rate_limited_request(payload):
    global LAST_REQUEST_TIME
    elapsed = time.time() - LAST_REQUEST_TIME
    if elapsed < REQUEST_INTERVAL:
        time.sleep(REQUEST_INTERVAL - elapsed)

    while True:
        response = requests.post(ANILIST_API, json=payload, headers=HEADERS)
        if response.status_code == 429:
            print("⚠️ Rate limited! Waiting 30 seconds...", flush=True)
            time.sleep(30)
            continue
        try:
            response.raise_for_status()
        except requests.HTTPError as e:
            print(f"⚠️ HTTP error: {e}, retrying in 10s...", flush=True)
            time.sleep(10)
            continue
        LAST_REQUEST_TIME = time.time()
        return response.json()


def fetch_page(page, per_page, media_type="MANGA"):
    query = QUERY_TEMPLATE.format(per_page=per_page)
    variables = {"page": page, "type": media_type}
    data = rate_limited_request({"query": query, "variables": variables})
    return data["data"]["Page"]


def load_state():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"last_page": 0}


def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2)


def load_results():
    if os.path.exists(SAVE_FILE):
        try:
            with open(SAVE_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except json.JSONDecodeError:
            print("⚠️ Corrupted results file detected! Backing it up and starting fresh.", flush=True)
            os.rename(SAVE_FILE, SAVE_FILE + ".corrupt")
            return {}
    return {}


def save_results(results):
    with open(SAVE_FILE, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)


def scrape_all(per_page=50, media_type="MANGA"):
    results = load_results()
    state = load_state()
    current_page = state["last_page"] + 1
    index = len(results) + 1

    first_page = fetch_page(1, per_page, media_type)
    total_pages = first_page["pageInfo"]["lastPage"]

    print(f"📚 Starting scrape: {total_pages} pages total", flush=True)

    while True:
        try:
            data = fetch_page(current_page, per_page, media_type)
        except Exception as e:
            print(f"⚠️ Error on page {current_page}: {e}", flush=True)
            print("⏳ Retrying in 20 seconds...", flush=True)
            time.sleep(20)
            continue  # retry same page

        for media in data["media"]:
            results[index] = {
                "id": media["id"],
                "titles": {
                    "preferred": media["title"]["userPreferred"],
                    "romaji": media["title"].get("romaji"),
                    "english": media["title"].get("english"),
                    "native": media["title"].get("native"),
                    "synonyms": media.get("synonyms", []),
                },
                "description": media.get("description", "No description"),
                "genres": media.get("genres", []),
                "status": media.get("status"),
                "type": media.get("type"),
                "format": media.get("format"),
                "score": media.get("averageScore"),
                "popularity": media.get("popularity"),
                "favourites": media.get("favourites"),
                "season": media.get("season"),
                "seasonYear": media.get("seasonYear"),
                "startDate": media.get("startDate"),
                "endDate": media.get("endDate"),
                "chapters": media.get("chapters"),
                "volumes": media.get("volumes"),
                "episodes": media.get("episodes"),
                "duration": media.get("duration"),
                "source": media.get("source"),
                "studios": [edge["node"]["name"] for edge in media.get("studios", {}).get("edges", [])],
                "isAdult": media.get("isAdult", False),
                "image": media["coverImage"]["large"],
                "bannerImage": media.get("bannerImage"),
                "color": media["coverImage"].get("color"),
            }
            index += 1

        save_results(results)
        save_state({"last_page": current_page})

        print(
            f"📄 Page {current_page}/{total_pages} | Titles scraped: {len(results)}",
            flush=True,
        )

        if not data["pageInfo"]["hasNextPage"]:
            print("\n✅ All pages scraped.", flush=True)
            break

        current_page += 1

    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AniList Manga Scraper")
    parser.add_argument("--perPage", type=int, default=50, help="Number of results per page (max 50)")
    args = parser.parse_args()

    per_page = args.perPage
    if per_page <= 0 or per_page > 50:
        print("⚠️ Invalid perPage value. Falling back to 20.", flush=True)
        per_page = 20

    comics = scrape_all(per_page=per_page, media_type="MANGA")
    print(f"🎉 Finished scraping {len(comics)} entries.", flush=True)
