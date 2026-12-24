"""Gradio Space entry point with the existing CineMatch FastAPI routes."""
import os
from pathlib import Path

os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")
os.environ["GRADIO_SSR_MODE"] = "False"
os.environ.setdefault("CINEMATCH_DB", str(Path.home() / ".cinematch" / "accounts.sqlite3"))

import spaces  # Import before torch so ZeroGPU can initialize its CUDA shim.
import gradio as gr
import torch
import uvicorn

from backend.app import create_app
from backend.model import ModelEngine


app = create_app()

# ZeroGPU preview uses a separate frozen model from the CPU REST API.
gpu_device = "cuda" if os.getenv("SPACES_ZERO_GPU") == "1" else "cpu"
gpu_engine = ModelEngine(Path(__file__).resolve().parent / "models/dacntt")
gpu_model = gpu_engine.models["M4"]
gpu_model["encoder"].to(gpu_device)
gpu_model["actor"].to(gpu_device)


def backend_status():
    """Read the model loaded by the parent FastAPI lifespan."""
    return {
        "status": "ok",
        "model": app.state.engine.name,
        "movies": len(app.state.catalog.movies),
        "trained_movies": len(app.state.engine.item_ids),
        "device": "cpu",
    }


@spaces.GPU(duration=30)
def preview_m4(raw_user):
    """Score a real KION prefix on GPU, without updating the frozen checkpoint."""
    raw_user = str(raw_user).strip()
    session = app.state.session_demo
    try:
        log = session.kion_log(raw_user)
        uid = gpu_engine.user_to_idx[raw_user]
        start = int(session.reported["M4"].loc[uid, "start"])
    except (KeyError, ValueError):
        raise gr.Error("Chọn user KION thuộc tập kiểm thử, ví dụ 459.") from None
    positions = [i for i in range(start) if log["rating"][i] >= 3 and log["items"][i] >= 0]
    candidates = [i for i in range(start, len(log["items"])) if log["items"][i] >= 0]
    if not positions or not candidates:
        raise gr.Error("User này chưa có đủ lịch sử hoặc ứng viên để kiểm tra.")
    with torch.inference_mode():
        ids = torch.tensor([log["items"][positions].tolist()], dtype=torch.long, device=gpu_device)
        labels = torch.tensor([[3*int(log["time"][i])+int(log["engagement_prefix"][i]) for i in positions]],
                              dtype=torch.long, device=gpu_device)
        encoder = gpu_model["encoder"]
        user_vector = encoder.item_emb(ids).mean(1)
        state = encoder(torch.tensor([uid], device=gpu_device), ids, labels,
                        torch.ones_like(ids, dtype=torch.bool), user_override=user_vector)
        action = gpu_model["actor"](state)[0]
        candidate_ids = torch.tensor(log["items"][candidates].tolist(), dtype=torch.long, device=gpu_device)
        scores = encoder.item_emb(candidate_ids) @ action
        order = torch.argsort(scores, descending=True, stable=True)[:10].cpu().tolist()
        values = scores.cpu().tolist()
    return {"model": "M4", "device": gpu_device, "user_id": raw_user,
            "scope": "Xếp hạng ứng viên tại bước đầu của phiên; chưa cập nhật phản hồi.",
            "candidate_count": len(candidates),
            "top10": [{"movie_id": log["raw_items"][candidates[i]],
                       "title": app.state.catalog.movies[log["raw_items"][candidates[i]]]["title"],
                       "score": values[i]} for i in order]}


with gr.Blocks(analytics_enabled=False) as demo:
    gr.Markdown("# CineMatch\nMáy chủ gợi ý phim M4.")
    gr.Markdown("[Kiểm tra API](/health) · [Tài liệu API](/docs)")
    status_output = gr.JSON(label="Trạng thái máy chủ")
    gr.Button("Kiểm tra kết nối").click(
        fn=backend_status, inputs=None, outputs=status_output, api_name="backend_status"
    )
    gr.Markdown("## Kiểm tra suy luận M4 trên GPU\n"
                "Dùng lịch sử đầu phiên KION để xếp hạng ứng viên ở bước đầu.")
    example_user = gr.Textbox(label="User KION", value="459")
    prediction = gr.JSON(label="Kết quả suy luận M4")
    gr.Button("Chạy M4").click(fn=preview_m4, inputs=example_user,
                              outputs=prediction, api_name="preview_m4")

# Existing /health, /auth, /movies, /recommendations and /demo routes are
# registered first. Mounting the Gradio UI last preserves their URLs.
app = gr.mount_gradio_app(app, demo, path="/", ssr_mode=False)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "7860")))
