import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SessionExperiment } from "@/components/recommendation/SessionExperiment";
import { sessionService } from "@/services/sessionService";
import type { User } from "@/types";
import type { SessionConfig, SessionResult } from "@/types/session";

vi.mock("@/services/api", () => ({ getErrorMessage: (error: Error) => error.message }));
vi.mock("@/services/sessionService", () => ({ sessionService: { config: vi.fn(), users: vi.fn(), kion: vi.fn(), account: vi.fn() } }));
vi.mock("@/services/userService", () => ({ userService: { getHistory: vi.fn(async () => []) } }));
vi.mock("@/components/movie/MovieGrid", () => ({ MovieGrid: () => <div>Ranked session movies</div> }));
vi.mock("@/components/movie/MoviePoster", () => ({ MoviePoster: () => <div>Next movie poster</div> }));

const film = { id: "11", title: "Chosen movie", genres: [], contentType: "Movie" as const };
const config: SessionConfig = {
  default_model: "M4", cohort_users: 10000, train_users: 7000, test_users: 3000, trained_movies: 7506,
  catalog_movies: 15963, evaluated_sessions: 2927,
  models: [{ id: "M4", label: "M4", context: "joint", sessions: 2927 }],
};
const initial: SessionResult = {
  protocol: "dacntt_logged_session_v1", source: "kion", user_id: "459", model: "M4", model_label: "M4", top_k: 10,
  prefix_count: 1, initial_state_count: 1, state_count: 1, candidate_count: 3, completed_steps: 0, remaining_count: 3,
  finished: false, relevant_count: null, unknown_candidates_excluded: 0, next_pick: { movie: film, score: 1 }, ranked: [],
  input_history: [], metrics: null, verification: { available: true, matches: null, max_metric_difference: null },
  checkpoint_updated: false, profile_updated: false,
};
const complete: SessionResult = { ...initial, finished: true, remaining_count: 0, completed_steps: 3, state_count: 4,
  next_pick: null, relevant_count: 2, metrics: { "Precision@10": .2, "Recall@10": 1, "MAP@10": .8, "NDCG@10": .9 },
  verification: { available: true, matches: true, max_metric_difference: 0 } };
const user: User = { id: "viewer", profileId: "local:viewer", name: "Viewer", email: "viewer@example.test", createdAt: "2026-11-01" };
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(sessionService.config).mockResolvedValue(config);
  vi.mocked(sessionService.users).mockResolvedValue({ items: [{ id: "459", prefix_count: 1, candidate_count: 3 }], total: 2927 });
});
afterEach(cleanup);

function setup(accountUser?: User) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><SessionExperiment {...(accountUser ? { accountUser } : {})} /></QueryClientProvider>);
}

describe("DACNTT logged-session experiment", () => {
  it("starts M4 and reveals feedback only after stepping; metrics appear after completion", async () => {
    vi.mocked(sessionService.kion).mockResolvedValueOnce(initial).mockResolvedValueOnce({ ...initial, completed_steps: 1, remaining_count: 2, state_count: 2,
      ranked: [{ movie: film, rank: 1, watched_pct: 75, rating_proxy: 4, reward: 4, relevant: true, state_count_after: 2 }] }).mockResolvedValueOnce(complete);
    setup();
    await waitFor(() => expect(screen.getByRole("button", { name: "Bắt đầu từng lượt" })).toBeEnabled());
    expect(sessionService.kion).not.toHaveBeenCalled();
    expect(screen.getByText("M4 · Joint CSAW + Cross-Entropy")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mô hình thực nghiệm")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu từng lượt" }));
    await screen.findByText("Chưa đưa phản hồi của phim này vào state.");
    expect(document.getElementById("session-metrics-heading")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Nhận phản hồi/ }));
    await screen.findByText("Đã xếp hạng 1 / 3 phim");
    expect(sessionService.kion).toHaveBeenLastCalledWith("459", { model: "M4", top_k: 10, steps: 1, finish: false });
    fireEvent.click(screen.getByRole("button", { name: "Chạy hết phần còn lại" }));
    expect(await screen.findByText("Thứ tự phim khớp kết quả notebook đã lưu.")).toBeInTheDocument();
    expect(screen.getByText("20.00%")).toBeInTheDocument();
    expect(screen.getByText(/Precision vẫn chia cho 10/)).toBeInTheDocument();
  });

  it("uses account authentication scope and history version without borrowing a KION identity", async () => {
    vi.mocked(sessionService.account).mockResolvedValue({ ...initial, source: "account", user_id: null, history_version: "v1", prefix_choices: [1, 2], verification: { available: false, matches: null, max_metric_difference: null } });
    setup(user);
    await waitFor(() => expect(screen.getByRole("button", { name: "Bắt đầu từng lượt" })).toBeEnabled());
    expect(screen.queryByLabelText("User thuộc tập test")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu từng lượt" }));
    await screen.findByText("Chưa đưa phản hồi của phim này vào state.");
    fireEvent.click(screen.getByRole("button", { name: /Nhận phản hồi/ }));
    await waitFor(() => expect(sessionService.account).toHaveBeenLastCalledWith(user.profileId, { model: "M4", top_k: 10, steps: 1, finish: false, history_version: "v1" }));
    expect(sessionService.kion).not.toHaveBeenCalled();
  });

  it("shows the selected session result without static report comparison tables", async () => {
    vi.mocked(sessionService.kion).mockResolvedValue(complete);
    setup();
    await waitFor(() => expect(screen.getByRole("button", { name: "Xem kết quả cả phiên" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Xem kết quả cả phiên" }));
    await screen.findByText("Phiên đã hoàn tất");
    expect(screen.queryByText("Đối chiếu số liệu thực nghiệm trong báo cáo")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByText("20.00%")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mô hình thực nghiệm")).not.toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    expect(sessionService.kion).toHaveBeenLastCalledWith("459", { model: "M4", top_k: 10, steps: 0, finish: true });
  });
});
