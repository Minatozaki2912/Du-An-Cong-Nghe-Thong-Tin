"""Frozen DACNTT M4 inference, matching the supplied notebook."""
from pathlib import Path

import torch
from torch import nn


class PaperStateEncoder(nn.Module):
    def __init__(self, user_init, item_init, dim=100):
        super().__init__()
        self.user_emb = nn.Embedding.from_pretrained(user_init, freeze=True)
        self.item_emb = nn.Embedding.from_pretrained(item_init, freeze=True)
        self.conv = nn.Conv1d(dim, dim, kernel_size=1)
        self.fusion = nn.Sequential(nn.Linear(3*dim, dim), nn.ReLU())

    def forward(self, users, items, labels, valid, use_context=True, user_override=None):
        e = self.item_emb(items)
        if not use_context:
            return (e*valid.unsqueeze(-1)).sum(1)/valid.sum(1, keepdim=True)
        lengths = valid.sum(1)
        last_label = labels.gather(1, (lengths-1).unsqueeze(1))
        matching = valid & (labels == last_label)
        p = self.conv(e.transpose(1, 2)).transpose(1, 2)
        query = (p*matching.unsqueeze(-1)).sum(1)/matching.sum(1, keepdim=True)
        attention = (p*query.unsqueeze(1)).sum(-1).masked_fill(~valid, -torch.inf).softmax(1)
        q = (p*attention.unsqueeze(-1)).sum(1)
        u = self.user_emb(users) if user_override is None else user_override
        return self.fusion(torch.cat([u*q, u, q], -1))


class Actor(nn.Module):
    def __init__(self, dim, hidden):
        super().__init__()
        self.net = nn.Sequential(nn.Linear(dim, hidden), nn.ReLU(), nn.Linear(hidden, hidden),
                                 nn.ReLU(), nn.Linear(hidden, dim), nn.Tanh())

    def forward(self, state):
        return self.net(state)


class ModelEngine:
    def __init__(self, directory: Path):
        self.directory = Path(directory)
        self.models = {}
        # The website serves one checkpoint. Other models remain offline report data.
        for key in ("M4",):
            payload = torch.load(self.directory/f"{key}.pt", map_location="cpu", weights_only=True)
            if payload.get("format") != "dacntt_session_v1" or payload["model_id"] != key:
                raise ValueError("Install the DACNTT bundle with python -m backend.import_dacntt")
            weights, config = payload["encoder"], payload["config"]
            encoder = PaperStateEncoder(weights["user_emb.weight"], weights["item_emb.weight"], config["EMBED_DIM"])
            encoder.load_state_dict(weights, strict=True)
            actor = Actor(config["EMBED_DIM"], config["HIDDEN"])
            actor.load_state_dict(payload["actor"], strict=True)
            encoder.eval().requires_grad_(False); actor.eval().requires_grad_(False)
            self.models[key] = {"encoder": encoder, "actor": actor, "label": payload["label"],
                                "context": payload["context"], "baseline": payload["baseline"], "payload": payload}
        reference = self.models["M4"]["payload"]
        self.name, self.config = "M4", reference["config"]
        self.encoder, self.actor = self.models["M4"]["encoder"], self.models["M4"]["actor"]
        self.user_ids = [str(int(i)) for i in reference["user_ids"]]
        self.item_ids = [str(int(i)) for i in reference["item_ids"]]
        self.user_to_idx = {raw: i for i, raw in enumerate(self.user_ids)}
        self.item_to_idx = {raw: i for i, raw in enumerate(self.item_ids)}
        self.pool = torch.arange(len(self.item_ids))
        self.fingerprint = reference["fingerprint"]
        for model in self.models.values():
            if not torch.equal(model["payload"]["item_ids"], reference["item_ids"]) or model["payload"]["fingerprint"] != self.fingerprint:
                raise ValueError("DACNTT checkpoints have different mappings/cohort signatures")

    @torch.inference_mode()
    def action(self, model_id, items, labels, user_vector=None, uid=0):
        model = self.models[model_id]
        ids = torch.tensor([list(items)], dtype=torch.long)
        contexts = torch.tensor([list(labels)], dtype=torch.long)
        if not ids.numel() or ids.shape != contexts.shape:
            raise ValueError("Cần ít nhất một phim có embedding trong lịch sử đầu vào.")
        override = user_vector.reshape(1, -1) if user_vector is not None else None
        state = model["encoder"](torch.tensor([uid]), ids, contexts, torch.ones_like(ids, dtype=torch.bool),
                                  use_context=not model["baseline"], user_override=override)
        return model["actor"](state)[0]

    @torch.inference_mode()
    def scores(self, model_id, action, candidates):
        scores = self.models[model_id]["encoder"].item_emb(torch.tensor(list(candidates), dtype=torch.long)) @ action
        if not torch.isfinite(scores).all():
            raise ValueError("Model trả điểm không hữu hạn.")
        return scores
