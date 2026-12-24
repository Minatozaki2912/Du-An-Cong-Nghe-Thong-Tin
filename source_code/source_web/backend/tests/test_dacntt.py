"""DACNTT session parity, hidden feedback, account isolation and HTTP contract."""
import copy
import json
from datetime import datetime
from zoneinfo import ZoneInfo

import numpy as np
import pytest
import torch
from fastapi.testclient import TestClient

from backend.app import DEFAULT_DATA, DEFAULT_MODELS, create_app
from backend.catalog import Catalog
from backend.model import ModelEngine
from backend.sessions import SessionDemo, make_log, session_metrics
from backend.storage import Storage


@pytest.fixture(scope="module")
def resources():
    torch.set_num_threads(2)
    engine = ModelEngine(DEFAULT_MODELS)
    catalog = Catalog(DEFAULT_DATA, engine)
    return engine, catalog


@pytest.fixture
def api(resources, tmp_path):
    engine, catalog = resources
    storage = Storage(tmp_path/"accounts.sqlite3")
    with TestClient(create_app(engine, catalog, storage)) as client:
        yield client, storage


def account(client, email="viewer@example.test"):
    response = client.post("/auth/register", json={"name": "Viewer", "email": email, "password": "testing-pass-123"})
    assert response.status_code == 201
    auth = response.json()
    return auth["user"], {"Authorization": "Bearer "+auth["token"]}


def test_fixed_cohort_and_only_m4_is_loaded(resources):
    engine, catalog = resources
    assert list(engine.models) == ["M4"]
    assert (len(engine.item_ids), len(engine.user_ids), len(catalog.offline), len(catalog.movies)) == (7506, 10000, 219426, 15963)
    assert not catalog.train_users.intersection(catalog.test_users)
    assert len(catalog.train_users) == 7000 and len(catalog.test_users) == 3000
    assert sum(m["hasEmbedding"] for m in catalog.movies.values()) == 7506
    assert all(not p.requires_grad for model in engine.models.values() for module in (model["encoder"], model["actor"]) for p in module.parameters())


@pytest.mark.parametrize("model", ["M4"])
def test_session_order_and_every_metric_match_saved_notebook(resources, model):
    engine, catalog = resources
    demo = SessionDemo(engine, catalog)
    for uid in demo.reported[model].index[:8]:
        result = demo.kion(engine.user_ids[int(uid)], model, finish=True)
        assert result["verification"]["matches"] is True
        assert result["verification"]["max_metric_difference"] < 1e-12
        assert result["candidate_count"] == result["completed_steps"]
        assert len(set(result["ranked_positions"])) == result["candidate_count"]
        assert not set(result["initial_state_positions"]) & set(result["ranked_positions"])


def test_unseen_feedback_cannot_influence_first_choice_or_initial_state(resources):
    engine, catalog = resources
    demo = SessionDemo(engine, catalog)
    log = demo.kion_log("459")
    start = int(demo.reported["M4"].loc[engine.user_to_idx["459"], "start"])
    first = demo.replay(log, start, "M4", 0, False, 10, source="account")
    altered = copy.deepcopy(log)
    altered["watch"][start:] = 0; altered["pct"][start:] = 0; altered["rating"][start:] = 1
    altered["time"][start:] = 1-altered["time"][start:]
    second = demo.replay(altered, start, "M4", 0, False, 10, source="account")
    assert first["next_pick"] == second["next_pick"]
    assert first["input_history"] == second["input_history"]
    assert first["metrics"] is None and first["relevant_count"] is None
    assert "watched_pct" not in first["next_pick"]
    assert first["ranked"] == []
    stepped = demo.replay(altered, start, "M4", 1, False, 10, source="account")
    assert stepped["ranked"][0]["watched_pct"] == 0
    assert stepped["ranked"][0]["reward"] == 1
    assert stepped["state_count"] == first["state_count"]+1  # Rc, exactly as notebook


def test_short_and_zero_relevance_metrics_follow_report():
    log = {"rating": np.array([5, 4, 1])}
    result = session_metrics(log, [0, 1, 2], [0, 1, 2])
    assert result["Precision@10"] == .2
    assert result["Recall@10"] == result["MAP@10"] == result["NDCG@10"] == 1
    zero = session_metrics({"rating": np.array([1, 2])}, [0, 1], [0, 1])
    assert all(value == 0 for value in zero.values())


def test_rating_boundaries_keep_float64_labels_and_float32_watch(resources):
    engine, _ = resources
    values = [40, 40.000001, 60, 60.000001]
    log = make_log([{"movie_id": engine.item_ids[i], "watched_pct": p, "date": datetime(2021, 5, 1)} for i, p in enumerate(values)], engine)
    assert log["rating"].tolist() == [2, 3, 3, 4]
    assert log["watch"].dtype == np.float32


def test_public_session_api_and_legacy_protocol_removed(api):
    client, _ = api
    health = client.get("/health").json()
    assert health["model"] == "M4" and health["dataset"] == "KION_10K"
    assert health["movies"] == 15963 and health["trained_movies"] == 7506
    config = client.get("/demo/session/config").json()
    m4 = next(m for m in config["models"] if m["id"] == "M4")
    assert m4["sessions"] == 2927
    assert [m["id"] for m in config["models"]] == ["M4"]
    assert "reported_metrics" not in m4 and "catalog_comparison" not in config
    users = client.get("/demo/session/users?search=459").json()["items"]
    assert any(u["id"] == "459" for u in users)
    request = {"user_id": "459", "model": "M4", "steps": 0}
    first = client.post("/demo/session/kion", json=request).json()
    assert not first["finished"] and first["metrics"] is None
    stepped = client.post("/demo/session/kion", json={**request, "steps": 1}).json()
    full = client.post("/demo/session/kion", json={**request, "finish": True}).json()
    assert stepped["ranked"][0] == full["ranked"][0]
    assert first["next_pick"]["movie"] == full["ranked"][0]["movie"]
    assert full["verification"]["matches"]
    assert client.post("/demo/session/kion", json={**request, "user_id": "2"}).status_code == 404
    for changes in ({"model": "old"}, {"model": "M1"}, {"top_k": 12}, {"steps": -1}, {"steps": 5001}):
        assert client.post("/demo/session/kion", json={**request, **changes}).status_code == 422
    assert client.get("/demo/notebook/users").status_code == 404
    assert client.post("/recommendations/trial", json={}).status_code == 404


def test_account_session_is_private_readonly_and_guards_changed_history(api, resources):
    client, storage = api
    engine, catalog = resources
    user, headers = account(client)
    other, other_headers = account(client, "other@example.test")
    request = {"profile_id": user["profileId"], "finish": True}
    assert client.post("/users/me/session", json=request).status_code == 401
    assert client.post("/users/me/session", headers=other_headers, json=request).status_code == 403
    assert client.post("/users/me/session", headers=headers, json=request).status_code == 422
    ids = [m["id"] for m in catalog.popular(5)]
    unknown = next(raw for raw in catalog.movies if raw not in engine.item_to_idx)
    entries = [{"movie_id": raw, "watched_date": f"2026-01-{i+1:02}", "completion": completion}
               for i, (raw, completion) in enumerate(zip(ids[:4]+[unknown], ["all", "little", "most", "half", "all"]))]
    assert client.post("/users/me/onboarding/viewings", headers=headers, json={"items": entries}).status_code == 200
    before = storage.events(user["id"])
    weights = engine.encoder.conv.weight.clone()
    result = client.post("/users/me/session", headers=headers, json=request)
    assert result.status_code == 200, result.text
    full = result.json()
    assert full["candidate_count"] == 3 and full["prefix_count"] == 1
    assert full["unknown_candidates_excluded"] == 1 and full["relevant_count"] == 1
    assert full["source"] == "account" and full["verification"]["available"] is False
    assert full["profile_updated"] is False and full["checkpoint_updated"] is False
    assert storage.events(user["id"]) == before
    torch.testing.assert_close(weights, engine.encoder.conv.weight)
    assert all(r["movie"]["id"] != entries[0]["movie_id"] for r in full["ranked"])
    first = client.post("/users/me/session", headers=headers, json={**request, "finish": False, "steps": 1}).json()
    assert first["ranked"][0] == full["ranked"][0]
    assert client.post("/users/me/session", headers=headers, json={**request, "prefix_count": 4}).status_code == 422
    assert client.get("/users/me/history", headers=other_headers).json() == []
    client.post("/users/me/onboarding/viewings", headers=headers, json={"items": [{"movie_id": ids[4], "watched_date": "2026-01-09", "completion": "all"}]})
    stale = client.post("/users/me/session", headers=headers, json={**request, "history_version": full["history_version"]})
    assert stale.status_code == 409


def test_catalog_onboarding_auth_and_unknown_metadata(api, resources):
    client, storage = api
    engine, catalog = resources
    user, headers = account(client)
    assert client.get("/movies?recommendable_only=true").json()["total"] == 7506
    assert client.get("/movies").json()["total"] == 15963
    unknown = next(raw for raw in catalog.movies if raw not in engine.item_to_idx)
    assert client.get(f"/movies/{unknown}/similar").status_code == 200
    movies = catalog.popular(4)
    assert client.post("/recommendations", headers=headers, json={"profile_id": user["profileId"]}).json()["strategy"] == "starter"
    for movie in movies[:3]:
        assert client.post("/users/me/favorites", headers=headers, json={"movie_id": movie["id"]}).status_code == 204
    assert client.get("/users/me/onboarding", headers=headers).json()["view_count"] == 0
    body = {"items": [{"movie_id": m["id"], "watched_date": "2026-01-01", "completion": "most"} for m in movies[:3]]}
    assert client.post("/users/me/onboarding/viewings", headers=headers, json=body).json()["saved_count"] == 3
    assert client.post("/users/me/onboarding/viewings", headers=headers, json=body).json()["saved_count"] == 0
    result = client.post("/recommendations", headers=headers, json={"profile_id": user["profileId"]}).json()
    assert result["strategy"] == "personalized" and result["protocol"] == "dacntt_catalog"
    assert result["candidate_count"] == 7503
    assert result["profile_source"]["embedding"] == "observed_positive_history_mean"
    assert result["profile_source"]["input_scope"] == "all_observed_history"
    assert result["profile_source"]["positive_history_count"] == 3
    assert not {m["id"] for m in movies[:3]} & {r["movie"]["id"] for r in result["items"]}
    assert all(item["movie"]["hasEmbedding"] for item in result["items"])
    feedback = {"profile_id": user["profileId"], "movie_id": result["items"][0]["movie"]["id"], "feedback": "not_interested"}
    assert client.post("/recommendations/feedback", headers=headers, json=feedback).status_code == 204
    assert client.get("/users/me/onboarding", headers=headers).json()["view_count"] == 3
    assert client.post("/users/me/onboarding/viewings", headers=headers, json={"items": [{"movie_id": movies[3]["id"], "watched_date": "2999-01-01", "completion": "all"}]}).status_code == 422
    assert client.get("/auth/me", headers=headers).json()["id"] == user["id"]
    assert client.post("/auth/login", json={"email": "viewer@example.test", "password": "wrong"}).status_code == 401


def test_catalog_uses_all_positive_history_and_never_a_reserved_suffix(resources, monkeypatch):
    engine, catalog = resources
    demo = SessionDemo(engine, catalog)
    known = engine.item_ids[:6]
    unknown = next(raw for raw in catalog.movies if raw not in engine.item_to_idx)
    events = [{"id": str(i), "type": "view", "movie_id": raw,
               "watched_pct": pct, "timestamp": f"2026-01-{i+1:02}T20:00:00+07:00"}
              for i, (raw, pct) in enumerate(zip(known+[unknown], [75, 25, 50, 100, 0, 75, 100]))]
    calls = []
    original = engine.action

    def inspect(model_id, items, labels, user_vector=None, uid=0):
        calls.append((list(map(int, items)), user_vector.clone()))
        return original(model_id, items, labels, user_vector, uid)

    monkeypatch.setattr(engine, "action", inspect)
    response = demo.catalog_recommendations(events, ZoneInfo("Asia/Bangkok"), 10)
    assert response["strategy"] == "personalized"
    assert calls[0][0] == [0, 2, 3, 5]
    expected_vector = engine.encoder.item_emb.weight[[0, 2, 3, 5]].mean(0)
    torch.testing.assert_close(calls[0][1], expected_vector)
    profile = response["profile_source"]
    assert profile["view_count"] == 7 and profile["positive_history_count"] == 4
    assert profile["known_history_count"] == 6 and profile["unknown_history_count"] == 1
    assert profile["kion_user_id"] is None and profile["input_scope"] == "all_observed_history"
    assert response["candidate_count"] == 7500
    assert not {r["movie"]["id"] for r in response["items"]}.intersection(known)
    assert "metrics" not in response
