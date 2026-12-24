"""Recompute every M4 session and compare with the supplied saved notebook output."""
import json
from pathlib import Path
from time import perf_counter

import numpy as np
import torch

from .catalog import Catalog
from .model import ModelEngine
from .sessions import SessionDemo


def verify():
    root = Path(__file__).resolve().parents[1]
    torch.set_num_threads(2)
    engine = ModelEngine(root/"models/dacntt")
    catalog = Catalog(root/"data/dacntt", engine)
    demo = SessionDemo(engine, catalog)
    started = perf_counter()
    result = {"dataset": "DACNTT KION 10K", "models": {}, "checkpoint_updated": False}
    for key in engine.models:
        ids = demo.reported[key].index.tolist()
        if key != "M4":
            ids = ids[:64]
        rows, differences, mismatch = [], [], []
        for number, uid in enumerate(ids):
            raw = engine.user_ids[int(uid)]
            actual = demo.kion(raw, key, finish=True)
            rows.append(actual["metrics"])
            differences.append(actual["verification"]["max_metric_difference"])
            if not actual["verification"]["matches"]:
                mismatch.append(raw)
            if key == "M4" and (number+1) % 500 == 0:
                print(f"Verified {number+1}/{len(ids)} M4 sessions", flush=True)
        means = {metric: float(np.mean([row[metric] for row in rows])) for metric in rows[0]}
        result["models"][key] = {"sessions": len(ids), "matching_orders": len(ids)-len(mismatch),
                                 "mismatch_user_ids": mismatch, "max_metric_difference": max(differences),
                                 "recomputed_mean_metrics": means}
    result["seconds"] = perf_counter()-started
    result["passed"] = all(not row["mismatch_user_ids"] for row in result["models"].values())
    destination = root/"data/dacntt/verification"
    destination.mkdir(parents=True, exist_ok=True)
    (destination/"notebook_parity.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=2), flush=True)
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    verify()
