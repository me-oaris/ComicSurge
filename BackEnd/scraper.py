import argparse
import gzip
import html
import json
import os
import re
import time
import requests

ANILIST_API = "https://graphql.anilist.co"

MEDIA_FIELDS = """
      id
      title {
        userPreferred
        romaji
        english
        native
      }
      synonyms
      coverImage { medium large extraLarge color }
      bannerImage
      description(asHtml: false)
      status(version: 2)
      format
      countryOfOrigin
      averageScore
      popularity
      favourites
      trending
      genres
      tags {
        name
        rank
        isMediaSpoiler
        isGeneralSpoiler
      }
      isAdult
      startDate { year }
      chapters
      volumes
      staff(perPage: 5) {
        edges {
          role
          node {
            name { full }
          }
        }
      }
      recommendations(perPage: 10, sort: [RATING_DESC]) {
        nodes {
          rating
          mediaRecommendation {
            id
          }
        }
      }
"""

HEADERS = {"Content-Type": "application/json", "Accept": "application/json"}
DEFAULT_SAVE_FILE = "anilist_manga.json.gz"
DEFAULT_STATE_FILE = "anilist_state.json"

LAST_REQUEST_TIME = 0.0
REQUEST_INTERVAL = 2.1

_TAG_RE = re.compile(r"<[^>]+>")
_BR_RE = re.compile(r"<br\s*/?>", re.IGNORECASE)
_SOURCE_RE = re.compile(r"\s*\(Source:[^)]*\)\s*$", re.IGNORECASE)
_WS_RE = re.compile(r"[ \t]+")
_NEWLINES_RE = re.compile(r"\n{3,}")


def clean_description(text, max_len=1800):
    """Strip HTML tags, unescape entities, collapse whitespace, drop Source notes, and cap length."""
    if not text:
        return ""
    cleaned = _BR_RE.sub("\n", str(text))
    cleaned = _TAG_RE.sub("", cleaned)
    cleaned = html.unescape(cleaned)
    cleaned = cleaned.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = "\n".join(_WS_RE.sub(" ", line).strip() for line in cleaned.split("\n"))
    cleaned = _NEWLINES_RE.sub("\n\n", cleaned).strip()
    cleaned = _SOURCE_RE.sub("", cleaned).strip()
    if max_len and len(cleaned) > max_len:
        cleaned = cleaned[:max_len].rsplit(" ", 1)[0].strip()
    return cleaned


def atomic_write_json(path, data, indent=None):
    """Write JSON (or .json.gz) atomically via a temporary file so interruptions never corrupt data."""
    directory = os.path.dirname(os.path.abspath(path))
    if directory:
        os.makedirs(directory, exist_ok=True)
    tmp_path = f"{path}.tmp"
    if path.endswith(".gz"):
        with gzip.open(tmp_path, "wt", encoding="utf-8", compresslevel=6) as f:
            json.dump(data, f, separators=(",", ":"), ensure_ascii=False)
    else:
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=indent, separators=None if indent else (",", ":"), ensure_ascii=False)
    os.replace(tmp_path, path)


def read_json_auto(path):
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            return json.load(f)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def rate_limited_request(payload, max_retries=10):
    """Header-aware rate-limited POST respecting AniList's 30 req/min limit."""
    global LAST_REQUEST_TIME
    elapsed = time.time() - LAST_REQUEST_TIME
    if elapsed < REQUEST_INTERVAL:
        time.sleep(REQUEST_INTERVAL - elapsed)

    backoff = 6
    for attempt in range(1, max_retries + 1):
        try:
            response = requests.post(ANILIST_API, json=payload, headers=HEADERS, timeout=45)
        except requests.RequestException as e:
            print(f"⚠️ Network error (attempt {attempt}/{max_retries}): {e}, retrying in {backoff}s...", flush=True)
            time.sleep(backoff)
            backoff = min(backoff * 2, 60)
            continue

        if response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            wait_seconds = 30
            if retry_after:
                try:
                    wait_seconds = max(2, int(float(retry_after)) + 1)
                except ValueError:
                    wait_seconds = 30
            print(f"⚠️ Rate limited (429). Sleeping {wait_seconds}s...", flush=True)
            time.sleep(wait_seconds)
            continue

        if response.status_code >= 500:
            print(f"⚠️ AniList server error {response.status_code} (attempt {attempt}/{max_retries}), retrying in {backoff}s...", flush=True)
            time.sleep(backoff)
            backoff = min(backoff * 2, 60)
            continue

        if response.status_code == 400:
            # Return body so caller can handle gracefully (e.g. out-of-range page)
            print(f"⚠️ HTTP 400 from AniList: {response.text[:300]}", flush=True)
            response.raise_for_status()

        response.raise_for_status()
        data = response.json()
        LAST_REQUEST_TIME = time.time()

        # Preemptively pause if remaining quota is nearly exhausted
        rem_raw = response.headers.get("X-RateLimit-Remaining")
        if rem_raw is not None:
            try:
                remaining = int(rem_raw)
                if remaining <= 2:
                    reset_raw = response.headers.get("X-RateLimit-Reset")
                    wait_s = 12.0
                    if reset_raw:
                        try:
                            wait_s = max(2.0, min(65.0, float(reset_raw) - time.time() + 1.0))
                        except ValueError:
                            pass
                    time.sleep(wait_s)
            except ValueError:
                pass

        if "errors" in data and not data.get("data"):
            raise RuntimeError(f"GraphQL error: {data['errors']}")
        return data

    raise RuntimeError(f"Failed request to AniList after {max_retries} attempts.")


def build_batch_query(pages, per_page, media_args):
    blocks = []
    for p in pages:
        blocks.append(
            f"p{p}: Page(page: {p}, perPage: {per_page}) {{\n"
            f"  pageInfo {{ hasNextPage }}\n"
            f"  media({media_args}) {{\n{MEDIA_FIELDS}\n  }}\n"
            f"}}"
        )
    return "query {\n" + "\n".join(blocks) + "\n}"


def fetch_batch(pages, per_page, media_args):
    query = build_batch_query(pages, per_page, media_args)
    data = rate_limited_request({"query": query})
    return data.get("data") or {}


def extract_media_entry(media):
    cover = media.get("coverImage") or {}
    cover_large = cover.get("extraLarge") or cover.get("large") or cover.get("medium")
    cover_medium = cover.get("medium") or cover.get("large")

    # Keep top 12 non-spoiler tags (rank >= 40) for compact high-signal storage
    raw_tags = []
    for tag in media.get("tags") or []:
        if not tag or not tag.get("name"):
            continue
        if tag.get("isMediaSpoiler") or tag.get("isGeneralSpoiler"):
            continue
        rank = int(tag.get("rank") or 0)
        if rank >= 40:
            raw_tags.append({"name": tag["name"], "rank": rank})
    raw_tags.sort(key=lambda t: t["rank"], reverse=True)
    tags = raw_tags[:12]

    staff = []
    for edge in (media.get("staff") or {}).get("edges") or []:
        node = edge.get("node") or {}
        full_name = (node.get("name") or {}).get("full")
        if full_name:
            staff.append({"name": full_name, "role": edge.get("role") or ""})

    recommendations = []
    for node in (media.get("recommendations") or {}).get("nodes") or []:
        rec_id = ((node or {}).get("mediaRecommendation") or {}).get("id")
        if rec_id is not None:
            recommendations.append({"id": int(rec_id), "rating": int(node.get("rating") or 0)})

    title_obj = media.get("title") or {}
    preferred = (
        title_obj.get("userPreferred")
        or title_obj.get("romaji")
        or title_obj.get("english")
        or "Untitled"
    )
    entry = {
        "id": int(media["id"]),
        "titles": {
            "preferred": preferred,
            "romaji": title_obj.get("romaji"),
            "english": title_obj.get("english"),
            "native": title_obj.get("native"),
            "synonyms": [s for s in (media.get("synonyms") or []) if s][:8],
        },
        "description": clean_description(media.get("description") or ""),
        "genres": [g for g in (media.get("genres") or []) if g],
        "tags": tags,
        "status": media.get("status"),
        "format": media.get("format"),
        "countryOfOrigin": media.get("countryOfOrigin"),
        "score": media.get("averageScore"),
        "popularity": int(media.get("popularity") or 0),
        "favourites": int(media.get("favourites") or 0),
        "trending": int(media.get("trending") or 0),
        "startDate": {"year": (media.get("startDate") or {}).get("year")},
        "chapters": media.get("chapters"),
        "volumes": media.get("volumes"),
        "staff": staff,
        "recommendations": recommendations,
        "isAdult": bool(media.get("isAdult", False)),
        "image": cover_large,
        "coverMedium": cover_medium,
        "bannerImage": media.get("bannerImage"),
        "color": cover.get("color"),
    }
    # Strip None values from optional keys to save disk & bandwidth
    for opt_key in ("bannerImage", "color", "chapters", "volumes", "score"):
        if entry.get(opt_key) is None:
            entry.pop(opt_key, None)
    return entry


def load_state(state_file):
    if os.path.exists(state_file):
        try:
            with open(state_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except json.JSONDecodeError:
            pass
    return {"phase": 1, "pop_upper": 10_000_000, "phase1_floor": None, "year_cursor": 2027}


def save_state(state_file, state):
    atomic_write_json(state_file, state, indent=2)


def load_results(save_file):
    if os.path.exists(save_file):
        try:
            raw = read_json_auto(save_file)
            keyed = {}
            for entry in raw.values():
                if isinstance(entry, dict) and entry.get("id") is not None:
                    keyed[str(entry["id"])] = entry
            return keyed
        except Exception as e:
            backup = save_file + ".corrupt"
            print(f"⚠️ Corrupted results file ({e}); backing up to {backup} and starting fresh.", flush=True)
            os.replace(save_file, backup)
    return {}


def fetch_window(results, media_args, batch_pages=5, per_page=50, max_page=100, target=0, label=""):
    """Fetch up to 100 pages (5,000 entries) using batched Page aliases."""
    start_count = len(results)
    min_pop = None
    last_has_next = True
    current_page = 1

    while current_page <= max_page:
        if target and len(results) >= target:
            break
        end_page = min(max_page, current_page + batch_pages - 1)
        pages = list(range(current_page, end_page + 1))

        try:
            batch_data = fetch_batch(pages, per_page, media_args)
        except requests.HTTPError as e:
            if e.response is not None and e.response.status_code == 400 and len(pages) > 1:
                # Fallback to single-page if batch hit boundary
                batch_data = {}
                for p in pages:
                    try:
                        batch_data.update(fetch_batch([p], per_page, media_args))
                    except Exception:
                        break
            else:
                print(f"⚠️ Error fetching {label} pages {pages}: {e}", flush=True)
                time.sleep(10)
                continue
        except Exception as e:
            print(f"⚠️ Transient error on {label} pages {pages}: {e}", flush=True)
            time.sleep(10)
            continue

        window_empty = True
        for p in pages:
            pdata = batch_data.get(f"p{p}")
            if not pdata:
                continue
            media_list = pdata.get("media") or []
            if media_list:
                window_empty = False
            for media in media_list:
                entry = extract_media_entry(media)
                results[str(entry["id"])] = entry
                pop = entry["popularity"]
                if min_pop is None or pop < min_pop:
                    min_pop = pop
            last_has_next = bool((pdata.get("pageInfo") or {}).get("hasNextPage", False))
            if not last_has_next:
                break

        if window_empty or not last_has_next:
            break
        current_page = end_page + 1

    added = len(results) - start_count
    return added, min_pop, last_has_next


def scrape_all(
    target=115000,
    batch_pages=5,
    per_page=50,
    output_file=DEFAULT_SAVE_FILE,
    state_file=DEFAULT_STATE_FILE,
    reset=False,
):
    if reset:
        for path in (output_file, state_file):
            if os.path.exists(path):
                os.remove(path)
        print("🧹 Reset requested: cleared previous output and state files.", flush=True)

    results = load_results(output_file)
    state = load_state(state_file)
    t0 = time.time()

    print(
        f"🚀 Starting 100k+ batched AniList scrape | target={target or 'ALL'} | "
        f"batch={batch_pages}x{per_page} ({batch_pages * per_page}/req) | "
        f"existing={len(results)} | phase={state['phase']}",
        flush=True,
    )

    try:
        # Phase 1: Popularity-windowed sweep (captures the entire popular & mid-tier catalog first)
        while state["phase"] == 1:
            if target and len(results) >= target:
                break
            pop_upper = int(state["pop_upper"])
            media_args = f"type: MANGA, sort: [POPULARITY_DESC, ID_DESC], popularity_lesser: {pop_upper}"
            added, min_pop, has_next = fetch_window(
                results,
                media_args,
                batch_pages=batch_pages,
                per_page=per_page,
                target=target,
                label=f"pop<{pop_upper}",
            )

            elapsed_min = (time.time() - t0) / 60.0
            print(
                f"📦 [Phase 1] pop<{pop_upper} | +{added} new | total={len(results)} | "
                f"min_pop={min_pop} | elapsed={elapsed_min:.1f}m",
                flush=True,
            )

            if min_pop is None or not has_next:
                state["phase1_floor"] = min_pop if min_pop is not None else 0
                state["phase"] = 2
            else:
                next_upper = min_pop + 1
                if next_upper >= pop_upper:
                    next_upper = max(0, pop_upper - 1)
                state["pop_upper"] = next_upper
                if min_pop <= 10 or added < 200:
                    state["phase1_floor"] = next_upper
                    state["phase"] = 2

            atomic_write_json(output_file, results)
            save_state(state_file, state)

        # Phase 2: Year-bucketed sweep for low-popularity tail (bypasses tie plateaus!)
        floor_pop = state.get("phase1_floor")
        pop_filter = f", popularity_lesser: {int(floor_pop)}" if floor_pop and floor_pop > 0 else ""

        while state["phase"] == 2:
            if target and len(results) >= target:
                break
            year = int(state.get("year_cursor", 2027))
            if year < 1940:
                state["phase"] = 3
                save_state(state_file, state)
                break

            start_gt = year * 10000
            start_lt = (year + 1) * 10000
            media_args = (
                f"type: MANGA, sort: [POPULARITY_DESC, ID_DESC]"
                f"{pop_filter}, startDate_greater: {start_gt}, startDate_lesser: {start_lt}"
            )
            added, min_pop, has_next = fetch_window(
                results,
                media_args,
                batch_pages=batch_pages,
                per_page=per_page,
                target=target,
                label=f"year={year}",
            )

            # If a huge recent year capped at 5,000, grab a second slice by ID_DESC inside that year
            if has_next and (not target or len(results) < target):
                media_args_id = (
                    f"type: MANGA, sort: [ID_DESC]"
                    f"{pop_filter}, startDate_greater: {start_gt}, startDate_lesser: {start_lt}"
                )
                added2, _, _ = fetch_window(
                    results,
                    media_args_id,
                    batch_pages=batch_pages,
                    per_page=per_page,
                    target=target,
                    label=f"year={year}-id",
                )
                added += added2

            elapsed_min = (time.time() - t0) / 60.0
            print(
                f"📅 [Phase 2] year={year} | +{added} new | total={len(results)} | elapsed={elapsed_min:.1f}m",
                flush=True,
            )

            state["year_cursor"] = year - 1
            if added > 0 or year % 5 == 0:
                atomic_write_json(output_file, results)
            save_state(state_file, state)

        # Phase 3: Final undated/residual slices by ID_DESC & ID
        if state["phase"] == 3 and (not target or len(results) < target):
            for sort_dir in ("ID_DESC", "ID"):
                if target and len(results) >= target:
                    break
                media_args = f"type: MANGA, sort: [{sort_dir}]{pop_filter}"
                added, _, _ = fetch_window(
                    results,
                    media_args,
                    batch_pages=batch_pages,
                    per_page=per_page,
                    target=target,
                    label=f"tail-{sort_dir}",
                )
                print(f"🧹 [Phase 3] {sort_dir} | +{added} new | total={len(results)}", flush=True)
            state["phase"] = 4
            atomic_write_json(output_file, results)
            save_state(state_file, state)

    except KeyboardInterrupt:
        print("\n⏸️ Interrupted by user. Saving checkpoint...", flush=True)
        atomic_write_json(output_file, results)
        save_state(state_file, state)
        print(f"💾 Checkpoint saved with {len(results)} unique entries.", flush=True)
        return results

    atomic_write_json(output_file, results)
    size_mb = os.path.getsize(output_file) / (1024 * 1024)
    total_min = (time.time() - t0) / 60.0
    print(
        f"🎉 Done! Saved {len(results)} unique entries to {output_file} ({size_mb:.2f} MB) in {total_min:.1f}m.",
        flush=True,
    )
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AniList 100k+ Batched Manga Scraper")
    parser.add_argument("--target", type=int, default=115000, help="Target unique entries (0 = scrape all)")
    parser.add_argument("--batchPages", type=int, default=5, help="GraphQL Page aliases per HTTP request (1-6)")
    parser.add_argument("--perPage", type=int, default=50, help="Results per page (1-50)")
    parser.add_argument("--output", type=str, default=DEFAULT_SAVE_FILE, help="Output .json or .json.gz path")
    parser.add_argument("--state", type=str, default=DEFAULT_STATE_FILE, help="Resume state JSON file path")
    parser.add_argument("--interval", type=float, default=2.1, help="Minimum seconds between HTTP requests")
    parser.add_argument("--reset", action="store_true", help="Clear existing output and state before scraping")
    args = parser.parse_args()

    REQUEST_INTERVAL = max(1.0, args.interval)
    scrape_all(
        target=max(0, args.target),
        batch_pages=max(1, min(6, args.batchPages)),
        per_page=max(1, min(50, args.perPage)),
        output_file=args.output,
        state_file=args.state,
        reset=args.reset,
    )
