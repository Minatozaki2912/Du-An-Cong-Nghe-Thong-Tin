import math
import os
import sqlite3
from contextlib import asynccontextmanager
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo

import torch
import numpy as np
from fastapi import Depends, FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, field_validator, model_validator

from .catalog import Catalog
from .model import ModelEngine
from .sessions import SessionDemo, account_log, valid_prefixes
from .storage import Storage, public_user

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODELS = ROOT / "models/dacntt"
DEFAULT_DATA = ROOT / "data/dacntt"


class Login(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def email_address(cls, value):
        value = value.strip().lower()
        if "@" not in value or not value.split("@")[-1]:
            raise ValueError("Enter a valid email address")
        return value


class Registration(Login):
    name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=256)

    @field_validator("name")
    @classmethod
    def trimmed_name(cls, value):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Name must contain at least two characters")
        return value


class MovieRef(BaseModel):
    movie_id: str = Field(min_length=1, max_length=100)


class Interaction(MovieRef):
    type: Literal["click", "view", "favorite", "rating"]
    watched_pct: float | None = Field(default=None, ge=0, le=100, allow_inf_nan=False)
    watched_at: datetime | None = None

    @model_validator(mode="after")
    def valid_viewing(self):
        if self.type == "view":
            if self.watched_pct is None or self.watched_at is None:
                raise ValueError("A viewing requires watched_at and watched_pct.")
            if self.watched_at.tzinfo is None or self.watched_at.utcoffset() is None:
                raise ValueError("watched_at must include a timezone offset.")
            if self.watched_at > datetime.now(timezone.utc):
                raise ValueError("A viewing cannot be in the future.")
        elif self.watched_pct is not None or self.watched_at is not None:
            raise ValueError("Watch time and percentage are only accepted for view events.")
        return self


class Recommendation(BaseModel):
    profile_id: str = Field(min_length=1, max_length=100)
    top_k: int = Field(default=12, ge=1, le=100)
    model: Literal["M4"] = "M4"


class Feedback(MovieRef):
    profile_id: str
    feedback: Literal["not_interested", "more_like_this"]


class SessionOptions(BaseModel):
    model: Literal["M4"] = "M4"
    top_k: Literal[5, 10, 20] = 10
    steps: int = Field(default=0, ge=0, le=5000)
    finish: bool = False


class KionSession(SessionOptions):
    user_id: str = Field(min_length=1, max_length=30)


class AccountSession(SessionOptions):
    profile_id: str = Field(min_length=1, max_length=100)
    prefix_count: int | None = Field(default=None, ge=1)
    history_version: str | None = Field(default=None, min_length=64, max_length=64)


class OnboardingViewing(MovieRef):
    watched_date: date
    completion: Literal["all", "most", "half", "little"]


class OnboardingBatch(BaseModel):
    items: list[OnboardingViewing] = Field(min_length=1, max_length=30)

    @model_validator(mode="after")
    def unique_movies(self):
        if len({item.movie_id for item in self.items}) != len(self.items):
            raise ValueError("Select each movie only once.")
        return self


class Preferences(BaseModel):
    genres: list[str] = Field(default_factory=list, max_length=100)


class ProfilePatch(BaseModel):
    name: str = Field(min_length=2, max_length=100)


def create_app(engine=None, catalog=None, storage=None):
    @asynccontextmanager
    async def lifespan(app):
        # Tiny per-request matrix operations benefit from a bounded CPU pool.
        torch.set_num_threads(max(1, int(os.getenv("CINEMATCH_TORCH_THREADS", "2"))))
        app.state.engine = engine or ModelEngine(Path(os.getenv("DACNTT_MODELS_DIR", str(DEFAULT_MODELS))))
        app.state.catalog = catalog or Catalog(Path(os.getenv("DACNTT_DATA_DIR", str(DEFAULT_DATA))), app.state.engine)
        app.state.storage = storage or Storage(Path(os.getenv("CINEMATCH_DB", str(ROOT / "data/cinematch.sqlite3"))))
        app.state.timezone = ZoneInfo(os.getenv("CINEMATCH_TIMEZONE", "Asia/Bangkok"))
        app.state.session_demo = SessionDemo(app.state.engine, app.state.catalog)
        yield

    app = FastAPI(title="CineMatch — DACNTT M4 Session Demo", lifespan=lifespan)
    origins = os.getenv("CINEMATCH_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000").split(",")
    app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in origins],
                       allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
                       allow_headers=["Content-Type", "Authorization"])
    bearer = HTTPBearer(auto_error=False)

    def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
        account = app.state.storage.authenticate(credentials.credentials) if credentials else None
        if account is None:
            raise HTTPException(401, "Please log in again.")
        return account

    def require_movie(movie_id):
        movie = app.state.catalog.movies.get(movie_id)
        if movie is None:
            raise HTTPException(404, "Movie not found in the KION catalog.")
        return movie

    def require_profile(account, profile_id):
        if profile_id != account["profile_id"]:
            raise HTTPException(403, "This profile does not belong to your account.")

    def all_events(account):
        return sorted(app.state.storage.events(account["id"]),
                      key=lambda event: datetime.fromisoformat(event["timestamp"].replace("Z", "+00:00")))

    def preference_list(account):
        with app.state.storage.connect() as db:
            return [row[0] for row in db.execute("SELECT genre FROM preferences WHERE user_id = ? ORDER BY genre", (account["id"],))]

    @app.get("/health")
    def health():
        model = app.state.engine
        return {"status": "ok", "model": model.name, "device": "cpu", "movies": len(app.state.catalog.movies),
                "dataset": "KION_10K", "trained_movies": len(model.item_ids), "protocol": "dacntt_logged_session_v1",
                "metadata_language": app.state.catalog.metadata_language, "translated_movies": app.state.catalog.translated_movies,
                "users_in_checkpoint": len(model.user_ids), "dataset_sha256": app.state.catalog.dataset_sha256}

    @app.post("/auth/register", status_code=201)
    def register(body: Registration):
        try:
            account = app.state.storage.register(body.name, body.email, body.password)
        except sqlite3.IntegrityError:
            raise HTTPException(409, "An account with this email already exists.") from None
        return app.state.storage.session(account)

    @app.post("/auth/login")
    def login(body: Login):
        account = app.state.storage.login(body.email, body.password)
        if account is None:
            raise HTTPException(401, "That email and password don't match.")
        return app.state.storage.session(account)

    @app.get("/auth/me")
    def me(account=Depends(current_user)):
        return public_user(account)

    @app.post("/auth/forgot-password")
    def forgot_password():
        raise HTTPException(501, "Password reset email is not configured on this local backend.")

    @app.patch("/users/me")
    def update_profile(body: ProfilePatch, account=Depends(current_user)):
        name = body.name.strip()
        if len(name) < 2:
            raise HTTPException(422, "Please enter a name with at least two characters.")
        with app.state.storage.connect() as db:
            db.execute("UPDATE accounts SET name = ? WHERE id = ?", (name, account["id"]))
        return {**public_user(account), "name": name}

    @app.get("/users/me/history")
    def history(account=Depends(current_user)):
        events = all_events(account)
        return [{"id": e["id"], "type": e["type"], "timestamp": e["timestamp"],
                 "watchedPct": e.get("watched_pct"),
                 "source": e.get("source", "manual"), "timestampPrecision": e.get("timestamp_precision", "instant"),
                 "watchedDate": datetime.fromisoformat(e["timestamp"].replace("Z", "+00:00")).astimezone(app.state.timezone).date().isoformat() if e.get("timestamp_precision") == "day" else None,
                 "completion": e.get("completion"),
                 "movie": app.state.catalog.movies[e["movie_id"]]} for e in reversed(events) if e["movie_id"] in app.state.catalog.movies]

    def onboarding_status(account):
        engine = app.state.engine
        events = all_events(account)
        views = [event for event in events if event["type"] == "view" and event.get("watched_pct") is not None]
        log, _ = account_log(events, engine, app.state.timezone)
        positive = np.flatnonzero((log["rating"] >= 3) & (log["items"] >= 0))
        prefixes = valid_prefixes(log)
        return {"view_count": len(views), "unique_movie_count": len({event["movie_id"] for event in views}),
                "positive_history_count": len(positive), "ready_for_recommendations": len(views) >= 3 and bool(len(positive)),
                "session_ready": bool(prefixes), "known_movie_count": int((log["items"] >= 0).sum()),
                "already_watched_ids": list(dict.fromkeys(event["movie_id"] for event in views))}

    @app.get("/users/me/onboarding")
    def get_onboarding_status(account=Depends(current_user)):
        return onboarding_status(account)

    @app.post("/users/me/onboarding/viewings")
    def onboarding_viewings(body: OnboardingBatch, account=Depends(current_user)):
        today = datetime.now(app.state.timezone).date()
        for item in body.items:
            require_movie(item.movie_id)
            if item.watched_date > today:
                raise HTTPException(422, "Choose a viewing date up to today.")
        saved = 0
        percentages = {"all": 100, "most": 75, "half": 50, "little": 25}
        with app.state.storage.connect() as db:
            for item in body.items:
                if db.execute("SELECT 1 FROM events WHERE user_id=? AND movie_id=? AND type='view' LIMIT 1",
                              (account["id"], item.movie_id)).fetchone():
                    continue
                # This is a reported day, never an observed midnight playback.
                stamp = datetime.combine(item.watched_date, datetime.min.time(), tzinfo=app.state.timezone).astimezone(timezone.utc).isoformat()
                event_id = app.state.storage.add_event(db, account["id"], item.movie_id, "view", percentages[item.completion], stamp)
                db.execute("INSERT INTO viewing_details VALUES (?, 'onboarding', 'day', ?)", (event_id, item.completion))
                saved += 1
        return {"saved_count": saved, "skipped_existing": len(body.items) - saved, **onboarding_status(account)}

    @app.get("/users/me/recommendation-feedback")
    def recommendation_feedback(account=Depends(current_user)):
        with app.state.storage.connect() as db:
            rows = db.execute("SELECT movie_id, value FROM feedback WHERE user_id=?", (account["id"],)).fetchall()
        liked = sum(row["value"] == "more_like_this" for row in rows)
        return {"rated_count": len(rows), "liked_count": liked, "disliked_count": len(rows) - liked,
                "ratings": {row["movie_id"]: row["value"] for row in rows},
                "scope": "Personal explicit film feedback, not model accuracy or offline Recall/NDCG."}

    @app.post("/users/me/interactions", status_code=204)
    def interaction(body: Interaction, account=Depends(current_user)):
        require_movie(body.movie_id)
        if body.type == "favorite":
            return add_favorite(MovieRef(movie_id=body.movie_id), account)
        watched_at = body.watched_at.astimezone(timezone.utc).isoformat() if body.watched_at else None
        with app.state.storage.connect() as db:
            if body.type == "view" and db.execute(
                "SELECT 1 FROM events WHERE user_id = ? AND movie_id = ? AND type = 'view' AND timestamp = ? AND watched_pct = ?",
                (account["id"], body.movie_id, watched_at, body.watched_pct),
            ).fetchone():
                return Response(status_code=204)
            recent = db.execute("SELECT * FROM events WHERE user_id = ? ORDER BY timestamp DESC, rowid DESC LIMIT 1", (account["id"],)).fetchone()
            if not (body.type == "click" and recent and recent["movie_id"] == body.movie_id and recent["type"] == body.type):
                app.state.storage.add_event(db, account["id"], body.movie_id, body.type, body.watched_pct, watched_at)
        return Response(status_code=204)

    @app.get("/users/me/favorites")
    def favorites(account=Depends(current_user)):
        with app.state.storage.connect() as db:
            ids = [row[0] for row in db.execute("SELECT movie_id FROM favorites WHERE user_id = ? ORDER BY rowid DESC", (account["id"],))]
        return [require_movie(raw) for raw in ids]

    @app.post("/users/me/favorites", status_code=204)
    def add_favorite(body: MovieRef, account=Depends(current_user)):
        require_movie(body.movie_id)
        with app.state.storage.connect() as db:
            added = db.execute("INSERT OR IGNORE INTO favorites VALUES (?, ?)", (account["id"], body.movie_id)).rowcount
            if added:
                app.state.storage.add_event(db, account["id"], body.movie_id, "favorite")
        return Response(status_code=204)

    @app.delete("/users/me/favorites/{movie_id}", status_code=204)
    def remove_favorite(movie_id: str, account=Depends(current_user)):
        with app.state.storage.connect() as db:
            db.execute("DELETE FROM favorites WHERE user_id = ? AND movie_id = ?", (account["id"], movie_id))
        return Response(status_code=204)

    @app.get("/users/me/preferences")
    def preferences(account=Depends(current_user)):
        return {"genres": preference_list(account)}

    @app.put("/users/me/preferences")
    def save_preferences(body: Preferences, account=Depends(current_user)):
        if set(body.genres) - set(app.state.catalog.genres):
            raise HTTPException(422, "Choose genres from the movie catalog.")
        with app.state.storage.connect() as db:
            db.execute("DELETE FROM preferences WHERE user_id = ?", (account["id"],))
            db.executemany("INSERT INTO preferences VALUES (?, ?)", [(account["id"], g) for g in sorted(set(body.genres))])
        return {"genres": sorted(set(body.genres))}

    @app.get("/movies")
    def movies(search: str = "", genre: str = "", content_type: Literal["Movie", "TV Show"] | None = None,
               sort: Literal["popularity", "rating", "title"] = "popularity", page: int = Query(1, ge=1), page_size: int = Query(24, ge=1, le=100), recommendable_only: bool = False):
        needle = search.strip().casefold()
        values = [m for m in app.state.catalog.movies.values()
                  if (not needle or any(needle in title for title in app.state.catalog.search_titles[m["id"]]))
                  and (not genre or genre in m["genres"]) and (not content_type or content_type == m["contentType"])
                  and (not recommendable_only or m["hasEmbedding"])]
        # KION provides watch percentage, not a public movie rating. Rating is
        # intentionally absent; popularity is the fallback ordering.
        values.sort(key=(lambda m: m["title"].casefold()) if sort == "title" else (lambda m: (-m["popularity"], m["id"])))
        start = (page - 1) * page_size
        return {"items": values[start:start + page_size], "total": len(values), "page": page,
                "pageSize": page_size, "hasMore": start + page_size < len(values)}

    @app.get("/movies/popular")
    def popular(limit: int = Query(12, ge=1, le=100), genres: str = ""):
        return app.state.catalog.popular(limit, [g for g in genres.split(",") if g])

    @app.get("/movies/trending")
    def trending(limit: int = Query(10, ge=1, le=100)):
        # Offline dataset: this is historical popularity, not live traffic.
        return app.state.catalog.popular(limit)

    @app.get("/movies/featured")
    def featured():
        return app.state.catalog.popular(1)[0]

    @app.get("/movies/genres")
    def genres():
        return app.state.catalog.genres

    @app.get("/movies/{movie_id}/similar")
    def similar(movie_id: str, limit: int = Query(8, ge=1, le=100)):
        require_movie(movie_id)
        engine = app.state.engine
        if movie_id not in engine.item_to_idx:
            return app.state.catalog.popular(limit, app.state.catalog.movies[movie_id]["genres"], {movie_id})
        with torch.inference_mode():
            candidates = [i for i in engine.pool.tolist() if engine.item_ids[i] in app.state.catalog.movies and engine.item_ids[i] != movie_id]
            vector = engine.encoder.item_emb.weight[engine.item_to_idx[movie_id]]
            vectors = engine.encoder.item_emb.weight[candidates]
            scores = torch.nn.functional.cosine_similarity(vectors, vector.unsqueeze(0), dim=1)
            order = torch.argsort(scores, descending=True, stable=True)[:limit].tolist()
        return [app.state.catalog.movies[engine.item_ids[candidates[i]]] for i in order]

    @app.get("/movies/{movie_id}")
    def movie_details(movie_id: str):
        return require_movie(movie_id)

    @app.get("/demo/session/config")
    def session_config():
        return app.state.session_demo.config()

    @app.get("/demo/session/users")
    def session_users(search: str = Query(default="", max_length=30)):
        return app.state.session_demo.users(search)

    @app.post("/demo/session/kion")
    def kion_session(body: KionSession):
        try:
            return app.state.session_demo.kion(body.user_id, body.model, body.steps, body.finish, body.top_k)
        except KeyError as error:
            raise HTTPException(404, str(error)) from None
        except ValueError as error:
            raise HTTPException(422, str(error)) from None

    @app.post("/users/me/session")
    def account_session(body: AccountSession, account=Depends(current_user)):
        require_profile(account, body.profile_id)
        try:
            return app.state.session_demo.account(app.state.storage.events(account["id"]), app.state.timezone,
                body.model, body.steps, body.finish, body.top_k, body.prefix_count, body.history_version)
        except RuntimeError as error:
            raise HTTPException(409, str(error)) from None
        except ValueError as error:
            raise HTTPException(422, str(error)) from None

    @app.post("/recommendations")
    def recommendations(body: Recommendation, account=Depends(current_user)):
        require_profile(account, body.profile_id)
        with app.state.storage.connect() as db:
            rejected = {row[0] for row in db.execute("SELECT movie_id FROM feedback WHERE user_id=? AND value='not_interested'", (account["id"],))}
        return app.state.session_demo.catalog_recommendations(all_events(account), app.state.timezone, body.top_k, rejected)

    @app.post("/recommendations/feedback", status_code=204)
    def feedback(body: Feedback, account=Depends(current_user)):
        require_profile(account, body.profile_id)
        require_movie(body.movie_id)
        with app.state.storage.connect() as db:
            previous = db.execute("SELECT value FROM feedback WHERE user_id = ? AND movie_id = ?", (account["id"], body.movie_id)).fetchone()
            db.execute("INSERT OR REPLACE INTO feedback VALUES (?, ?, ?)", (account["id"], body.movie_id, body.feedback))
            if body.feedback == "more_like_this" and (previous is None or previous["value"] != body.feedback):
                app.state.storage.add_event(db, account["id"], body.movie_id, "feedback")
        return Response(status_code=204)

    return app


app = create_app()
