"""Fixed DACNTT KION 10K metadata and train-only popularity."""

import hashlib
import re
import json
from pathlib import Path

import numpy as np
import pandas as pd


# Match the frontend's existing genre links while preserving unmapped KION tags.
GENRE_LABELS = {
    "боевики": "Action", "комедии": "Comedy", "драмы": "Drama",
    "мелодрамы": "Romance", "романтика": "Romance", "триллеры": "Thriller",
    "мультфильм": "Animation", "мультфильмы": "Animation", "мультсериалы": "Animation",
    "анимация": "Animation", "фантастика": "Sci-Fi", "документальное": "Documentary",
    "приключения": "Adventure", "фэнтези": "Fantasy", "ужасы": "Horror",
    "детективы": "Mystery", "криминал": "Crime", "семейное": "Family",
    "военные": "War", "биография": "Biography", "исторические": "History",
    "историческое": "History", "аниме": "Anime", "вестерн": "Western",
}

# Normalize translated variants to the genre names already linked by the UI.
ENGLISH_GENRES = {
    "action": "Action", "fighters": "Action", "militant": "Action", "militants": "Action",
    "comedy": "Comedy", "comedies": "Comedy", "drama": "Drama", "dramas": "Drama",
    "drama films": "Drama", "melodrama": "Romance", "melodramas": "Romance", "romance": "Romance",
    "thriller": "Thriller", "thrillers": "Thriller", "detective": "Mystery", "detectives": "Mystery",
    "science fiction": "Sci-Fi", "fiction": "Sci-Fi", "documentary": "Documentary", "documentaries": "Documentary",
    "animated": "Animation", "animation": "Animation", "cartoon": "Animation", "cartoons": "Animation",
    "animated series": "Animation", "animated tv series": "Animation",
    "adventures": "Adventure", "horrors": "Horror", "historical": "History", "military": "War",
    "18 +": "18+",
}
ENGLISH_TITLE_COUNTRIES = {"usa", "united states", "uk", "united kingdom", "great britain",
                           "canada", "australia", "new zealand", "ireland"}

# Verified against the original release: the machine translation misidentifies
# this Adult record as The Lord of the Rings. Keep its actual original title.
TITLE_CORRECTIONS = {"632": "Lady of the Rings"}


def localized_title(original, translated):
    title_orig = str(original.get("title_orig", "")).strip()
    correction = TITLE_CORRECTIONS.get(str(original["item_id"]))
    if correction and title_orig == correction:
        return correction
    countries = {c.strip().casefold() for c in str(translated.get("countries", "")).split(",")}
    # Machine translations of Russian release names can differ from a film's
    # original English title, e.g. Search Party -> Naked Peppers.
    if countries & ENGLISH_TITLE_COUNTRIES and re.search(r"[A-Za-z]", title_orig) and not re.search(r"[\u0400-\u04ff]", title_orig):
        return title_orig
    return str(translated.get("title") or original.get("title") or title_orig or original["item_id"])


class Catalog:
    def __init__(self, directory: Path, engine):
        for name in ("items.csv", "interactions.csv", "user_split.csv", "manifest.json"):
            if not (directory / name).is_file():
                raise FileNotFoundError(f"Missing {directory / name}. Run: python -m backend.import_dacntt")
        self.directory = directory
        self.manifest = json.loads((directory/"manifest.json").read_text(encoding="utf-8"))
        if self.manifest["fingerprint"] != engine.fingerprint:
            raise ValueError("Dataset and model cohort fingerprints differ")
        self.movies = {}
        self.search_titles = {}
        poster_path = directory / "poster_index.json"
        poster_index = json.loads(poster_path.read_text(encoding="utf-8")) if poster_path.is_file() else {}
        metadata = pd.read_csv(directory / "items.csv").fillna("")
        english_path = directory / "items_en.csv"
        english_rows = {}
        if english_path.is_file():
            english = pd.read_csv(english_path).fillna("")
            if not {"item_id", "title", "description", "genres"}.issubset(english.columns):
                raise ValueError("items_en.csv is missing required metadata columns.")
            if english.item_id.duplicated().any():
                raise ValueError("items_en.csv contains duplicate item IDs.")
            english_rows = {str(int(row["item_id"])): row for row in english.to_dict("records")}
        self.metadata_language = "en"
        self.translated_movies = 0
        for row in metadata.to_dict("records"):
            raw_id = str(int(row["item_id"]))
            translated = english_rows.get(raw_id, row)
            if translated:
                self.translated_movies += 1
            genre_text = str(translated.get("genres") or row.get("genres", ""))
            genres = []
            for value in genre_text.split(","):
                value = value.strip()
                if value and value.casefold() not in ("no_genre", "no _ genre"):
                    default_label = value.title() if translated.get("genres") else value
                    genres.append(GENRE_LABELS.get(value, ENGLISH_GENRES.get(value.casefold(), default_label)))
            movie = {
                "id": raw_id,
                "title": localized_title(row, translated),
                "genres": list(dict.fromkeys(genres)),
                "contentType": "TV Show" if row.get("content_type") == "series" else "Movie",
                "hasEmbedding": raw_id in engine.item_to_idx,
                "overview": str(translated.get("description") or row.get("description", "")) or None,
            }
            year = row.get("release_year")
            if year:
                movie["releaseYear"] = int(float(year))
            poster = poster_index.get(raw_id)
            if poster and re.fullmatch(r"/posters/[0-9]+\.(jpg|png|webp)", poster.get("url", "")):
                movie["posterUrl"] = poster["url"]
                movie["posterSourceUrl"] = poster["source_url"]
            self.movies[raw_id] = movie
            # Keep Russian, original and translated names searchable after the
            # display language changes. Never change item IDs or embeddings.
            self.search_titles[raw_id] = (
                movie["title"].casefold(), str(row.get("title_orig", "")).casefold(),
                str(row.get("title", "")).casefold(), str(translated.get("title", "")).casefold(),
            )
        if not self.movies:
            raise ValueError("KION metadata does not contain checkpoint item IDs.")
        self.genres = sorted({g for m in self.movies.values() for g in m["genres"]})

        path = directory / "interactions.csv"
        digest = hashlib.sha256()
        with path.open("rb") as source:
            for block in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(block)
        self.dataset_sha256 = digest.hexdigest()
        frame = pd.read_csv(path, usecols=["user_id", "item_id", "last_watch_dt", "watched_pct"])
        frame["last_watch_dt"] = pd.to_datetime(frame["last_watch_dt"], errors="coerce")
        frame["watched_pct"] = pd.to_numeric(frame["watched_pct"], errors="coerce").clip(0, 100)
        frame = frame.dropna().copy()
        frame = frame[frame.user_id.isin([int(u) for u in engine.user_ids])].copy()
        frame["_row_order"] = np.arange(len(frame), dtype=np.int64)
        frame = frame.sort_values(["user_id", "last_watch_dt", "_row_order"], kind="mergesort")
        # Use original IDs as keys; never assume dataframe positions equal the
        # checkpoint's embedding indices.
        self.offline = frame.reset_index(drop=True)
        self.offline_users = self.offline.user_id.to_numpy()
        split = pd.read_csv(directory/"user_split.csv")
        self.train_users = set(split.loc[split.split == "train", "user_id"].astype(str))
        self.test_users = set(split.loc[split.split == "test", "user_id"].astype(str))
        if (len(frame), len(split), len(self.movies), len(self.train_users), len(self.test_users)) != (219426, 10000, 15963, 7000, 3000):
            raise ValueError("Expected the fixed DACNTT KION 10K dataset")
        for name in ("interactions.csv", "items.csv", "user_split.csv"):
            if hashlib.sha256((directory/name).read_bytes()).hexdigest() != self.manifest["files"][name]:
                raise ValueError(f"DACNTT dataset file changed: {name}")
        train = frame[frame.user_id.astype(str).isin(self.train_users)]
        popularity = train.loc[train.watched_pct > 60, "item_id"].value_counts().to_dict()
        for raw_id, movie in self.movies.items():
            movie["popularity"] = int(popularity.get(int(raw_id), 0))

    def popular(self, limit, genres=(), excluded=()):
        candidates = [m for m in self.movies.values() if m["id"] not in excluded]
        if genres:
            candidates = [m for m in candidates if set(genres).intersection(m["genres"])]
        return sorted(candidates, key=lambda m: (-m["popularity"], m["id"]))[:limit]
