"""Stateless replay of DACNTT's logged-session experiment, without training."""
import hashlib
import json
from datetime import datetime
from functools import lru_cache

import numpy as np
import pandas as pd
import torch


def engagement(mean):
    return 0 if mean < 1/3 else 1 if mean < 2/3 else 2


def make_log(rows, engine):
    pct = np.asarray([row["watched_pct"] for row in rows], dtype=np.float64)
    watch = pct.astype(np.float32) / 100.0
    previous = np.concatenate([[0.], np.cumsum(watch[:-1], dtype=np.float64)]) if len(watch) else np.array([])
    mean = np.divide(previous, np.arange(len(rows)), out=np.full(len(rows), .5), where=np.arange(len(rows)) > 0)
    return {"raw_items": [str(row["movie_id"]) for row in rows],
            "items": np.asarray([engine.item_to_idx.get(str(row["movie_id"]), -1) for row in rows], dtype=np.int64),
            "watch": watch, "pct": pct, "rating": np.clip(np.ceil(pct/20), 1, 5).astype(np.int64),
            "time": np.asarray([int(row["date"].weekday() >= 5) for row in rows], dtype=np.int64),
            "engagement_prefix": np.asarray([engagement(v) for v in mean], dtype=np.int64),
            "timestamps": [row["date"].isoformat() for row in rows]}


def account_log(events, engine, tz):
    views = [e for e in events if e["type"] == "view" and e.get("watched_pct") is not None]
    views.sort(key=lambda e: datetime.fromisoformat(e["timestamp"].replace("Z", "+00:00")))
    # The fixed cohort has one row per user/item; normalize web history likewise.
    last = {e["movie_id"]: i for i, e in enumerate(views)}
    views = [e for i, e in enumerate(views) if last[e["movie_id"]] == i]
    rows = [{"movie_id": e["movie_id"], "watched_pct": e["watched_pct"],
             "date": datetime.fromisoformat(e["timestamp"].replace("Z", "+00:00")).astimezone(tz)} for e in views]
    version = hashlib.sha256(json.dumps([(e["id"], e["movie_id"], e["timestamp"], e["watched_pct"]) for e in views]).encode()).hexdigest()
    return make_log(rows, engine), version


def valid_prefixes(log):
    positive = np.flatnonzero((log["rating"] >= 3) & (log["items"] >= 0))
    known = np.flatnonzero(log["items"] >= 0)
    if not len(positive) or not len(known) or positive[0] >= known[-1]:
        return []
    return list(range(int(positive[0])+1, int(known[-1])+1))


def session_metrics(log, ranked, candidates):
    relevant = {int(p) for p in candidates if int(log["rating"][p]) > 3}
    out = {}
    for k in (5, 10, 20):
        hits = np.asarray([p in relevant for p in ranked[:k]], dtype=np.float64)
        ranks = np.arange(1, len(hits)+1)
        ideal = (1/np.log2(np.arange(1, min(k, len(relevant))+1)+1)).sum()
        out.update({f"Precision@{k}": float(hits.sum()/k),
                    f"Recall@{k}": float(hits.sum()/len(relevant)) if relevant else 0.,
                    f"MAP@{k}": float((np.cumsum(hits)/ranks*hits).sum()/len(relevant)) if relevant else 0.,
                    f"NDCG@{k}": float((hits/np.log2(ranks+1)).sum()/ideal) if ideal else 0.})
    return out


class SessionDemo:
    def __init__(self, engine, catalog):
        self.engine, self.catalog = engine, catalog
        # M4's saved session records identify the replay prefix and provide an
        # independent parity check. Displayed metrics are recomputed by replay().
        self.reported = {"M4": pd.read_csv(catalog.directory/"reported/M4_sessions.csv").set_index("u_idx")}

    def config(self):
        report, model = self.reported["M4"], self.engine.models["M4"]
        models = [{"id": "M4", "label": model["label"], "context": model["context"], "sessions": len(report)}]
        return {"default_model": "M4", "serving_models": ["M4"], "protocol": "dacntt_logged_session_v1", "models": models,
                "catalog_movies": len(self.catalog.movies), "trained_movies": len(self.engine.item_ids),
                "cohort_users": 10000, "train_users": 7000, "test_users": 3000,
                "evaluated_sessions": len(report)}

    def users(self, search=""):
        rows = []
        for uid, record in self.reported["M4"].iterrows():
            raw = self.engine.user_ids[int(uid)]
            if raw.startswith(search.strip()):
                rows.append({"id": raw, "prefix_count": int(record.start), "candidate_count": int(record.n_candidates)})
            if len(rows) == 30:
                break
        return {"items": rows, "total": len(self.reported["M4"])}

    @lru_cache(maxsize=10000)
    def kion_log(self, raw):
        if raw not in self.catalog.test_users:
            raise KeyError("Chọn user thuộc tập test KION 10K.")
        uid = self.engine.user_to_idx[raw]
        if uid not in self.reported["M4"].index:
            raise ValueError("User này không có phiên đủ điều kiện trong báo cáo.")
        values = self.catalog.offline_users
        lo, hi = values.searchsorted(int(raw), "left"), values.searchsorted(int(raw), "right")
        frame = self.catalog.offline.iloc[lo:hi]
        return make_log([{"movie_id": str(int(r.item_id)), "watched_pct": r.watched_pct, "date": r.last_watch_dt.to_pydatetime()}
                         for r in frame.itertuples()], self.engine)

    def kion(self, raw, model="M4", steps=0, finish=False, top_k=10):
        log = self.kion_log(raw)
        uid = self.engine.user_to_idx[raw]
        start = int(self.reported[model].loc[uid, "start"])
        return self.replay(log, start, model, steps, finish, top_k, source="kion", uid=uid, raw_user=raw)

    def account(self, events, tz, model="M4", steps=0, finish=False, top_k=10, prefix_count=None, history_version=None):
        log, version = account_log(events, self.engine, tz)
        if history_version is not None and version != history_version:
            raise RuntimeError("Lịch sử đã thay đổi. Hãy bắt đầu lại phiên kiểm tra.")
        choices = valid_prefixes(log)
        if not choices:
            raise ValueError("Cần ít nhất 2 phim khác nhau có embedding, và có phim xem trên 40% trước phim dùng để kiểm tra. Hãy thêm lịch sử xem thực tế.")
        start = choices[0] if prefix_count is None else prefix_count
        if start not in choices:
            raise ValueError("Số phim đầu vào phải giữ lại ít nhất một phim có embedding để kiểm tra.")
        result = self.replay(log, start, model, steps, finish, top_k, source="account")
        return {**result, "history_version": version, "prefix_choices": choices,
                "scope": "Mô phỏng theo phiên từ lịch sử tự khai báo; không phải độ chính xác chung với người dùng mới."}

    @torch.inference_mode()
    def replay(self, log, start, model_id, steps, finish, top_k, *, source, uid=0, raw_user=None):
        engine, model = self.engine, self.engine.models[model_id]
        positions = [p for p in range(start) if log["rating"][p] >= 3 and log["items"][p] >= 0]
        if not positions:
            raise ValueError("Lịch sử đầu phiên chưa có phim có embedding được xem trên 40%.")
        context_name = model["context"]
        def label(time, eng):
            return int(time) if context_name == "time" else int(eng) if context_name == "engagement" else 3*int(time)+int(eng)
        labels = [label(log["time"][p], log["engagement_prefix"][p]) for p in positions]
        initial_positions = list(positions)
        candidates = [p for p in range(start, len(log["items"])) if log["items"][p] >= 0]
        if not candidates:
            raise ValueError("Phiên không còn phim có embedding để xếp hạng.")
        original = list(candidates)
        if steps > len(candidates) and not finish:
            raise ValueError("Số lượt vượt quá số phim trong phiên.")
        steps = len(candidates) if finish else steps
        initial_ids = torch.tensor(log["items"][positions])
        # Baseline notebooks store exactly the prefix mean in each test-user row.
        # M4 explicitly overrides it with the initial prefix mean at evaluation.
        user_vector = model["encoder"].user_emb.weight[uid] if source == "kion" and model_id != "M4" else model["encoder"].item_emb(initial_ids).mean(0)
        sum_watch, count = float(log["watch"][:start].sum(dtype=np.float64)), start
        ranked, records, next_pick = [], [], None
        for step in range(steps+1):
            if not candidates:
                break
            action = engine.action(model_id, log["items"][positions], labels, user_vector, uid)
            scores = engine.scores(model_id, action, log["items"][candidates])
            choice = int(torch.argsort(scores, descending=True, stable=True)[0])
            chosen, score = candidates[choice], float(scores[choice])
            if step == steps:
                next_pick = {"movie": self.catalog.movies[log["raw_items"][chosen]], "score": score}
                break
            # Read feedback only after selecting the candidate. Rc is 1..5, so
            # every selected known film is appended under the notebook's reward>0 rule.
            new_label = label(log["time"][chosen], engagement(sum_watch/count if count else .5))
            reward = int(log["rating"][chosen])
            if reward > 0:
                positions.append(chosen); labels.append(new_label)
            sum_watch += float(log["watch"][chosen]); count += 1
            ranked.append(chosen); candidates.remove(chosen)
            records.append({"movie": self.catalog.movies[log["raw_items"][chosen]], "rank": len(ranked),
                            "watched_pct": float(log["pct"][chosen]), "rating_proxy": reward, "reward": reward,
                            "relevant": reward > 3, "timestamp": log["timestamps"][chosen],
                            "score": score, "state_count_after": len(positions), "added_context": new_label})
        finished = not candidates
        metrics = session_metrics(log, ranked, original) if finished else None
        verification = {"available": source == "kion", "matches": None, "max_metric_difference": None}
        if source == "kion" and finished:
            expected = self.reported[model_id].loc[uid]
            expected_order = json.loads(expected.ranked_positions)
            verification.update(matches=ranked == expected_order,
                                max_metric_difference=max(abs(metrics[key]-float(expected[key])) for key in metrics))
        return {"protocol": "dacntt_logged_session_v1", "source": source, "user_id": raw_user,
                "model": model_id, "model_label": model["label"], "top_k": top_k,
                "prefix_count": start, "initial_state_count": len(initial_positions), "state_count": len(positions),
                "candidate_count": len(original), "remaining_count": len(candidates), "completed_steps": len(ranked),
                "finished": finished, "ranked": records, "next_pick": next_pick, "metrics": metrics,
                "relevant_count": sum(log["rating"][p] > 3 for p in original).item() if finished else None,
                "unknown_candidates_excluded": sum(log["items"][start:] < 0).item(),
                "input_history": [{"movie": self.catalog.movies[log["raw_items"][p]], "timestamp": log["timestamps"][p],
                                   "watched_pct": float(log["pct"][p]), "included_in_state": p in initial_positions}
                                  for p in range(start) if log["raw_items"][p] in self.catalog.movies],
                "initial_state_positions": initial_positions, "state_positions": positions,
                "ranked_positions": ranked, "verification": verification,
                "checkpoint_updated": False, "profile_updated": False,
                "context_rule": "Nhãn của phần tử cuối state, cập nhật sau mỗi phản hồi; Rc = rating proxy 1–5."}

    @torch.inference_mode()
    def catalog_recommendations(self, events, tz, top_k, rejected=()):
        log, _ = account_log(events, self.engine, tz)
        positive = np.flatnonzero((log["rating"] >= 3) & (log["items"] >= 0))
        excluded = set(log["raw_items"]) | set(rejected)
        if len(log["items"]) < 3 or not len(positive):
            return {"strategy": "starter", "items": [{"movie": m, "reason": "Phim phổ biến trong tập train DACNTT"}
                    for m in self.catalog.popular(top_k, excluded=excluded)], "model": "M4", "protocol": "dacntt_catalog"}
        ids = log["items"][positive]
        labels = 3*log["time"][positive]+log["engagement_prefix"][positive]
        user = self.engine.encoder.item_emb(torch.tensor(ids)).mean(0)
        action = self.engine.action("M4", ids, labels, user)
        indices = [i for i, raw in enumerate(self.engine.item_ids) if raw not in excluded]
        scores = self.engine.scores("M4", action, indices)
        order = torch.argsort(scores, descending=True, stable=True)[:top_k].tolist()
        return {"strategy": "personalized", "model": "M4", "protocol": "dacntt_catalog",
                "candidate_count": len(indices), "profile_source": {"kind": "new_user", "embedding": "observed_positive_history_mean",
                     "input_scope": "all_observed_history", "view_count": len(log["items"]),
                     "known_history_count": int((log["items"] >= 0).sum()),
                     "unknown_history_count": int((log["items"] < 0).sum()),
                     "positive_history_count": len(positive), "kion_user_id": None},
                "items": [{"movie": self.catalog.movies[self.engine.item_ids[indices[i]]], "reason": "M4 xếp hạng từ lịch sử đã xem"} for i in order]}
