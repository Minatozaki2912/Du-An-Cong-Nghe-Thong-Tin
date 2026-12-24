import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HistorySetup } from "@/components/recommendation/QuickHistorySetup";
import { userService } from "@/services/userService";
import type { OnboardingStatus, User } from "@/types";

vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: ReactNode }) => <a>{children}</a> }));
vi.mock("@/services/api", () => ({ QUICK_ONBOARDING_SUPPORTED: true, getErrorMessage: (error: Error) => error.message }));
vi.mock("@/services/movieService", () => ({ movieService: {
  getPopular: vi.fn(async () => ["One", "Two", "Three"].map((title, index) => ({ id: String(index + 1), title, genres: [], contentType: "Movie", releaseYear: 2020 }))),
  getMovies: vi.fn(async () => ({ items: ["One", "Two", "Three"].map((title, index) => ({ id: String(index + 1), title, genres: [], contentType: "Movie", releaseYear: 2020 })) })),
} }));
vi.mock("@/services/userService", () => ({ userService: { getHistory: vi.fn(async () => []), getOnboardingStatus: vi.fn(), saveOnboardingViewings: vi.fn() } }));

const user: User = { id: "new-user", profileId: "local:new-user", name: "Viewer", email: "viewer@example.test", createdAt: "2026-11-01" };
const empty: OnboardingStatus = { view_count: 0, unique_movie_count: 0, positive_history_count: 0, ready_for_recommendations: false, already_watched_ids: [] };
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(userService.getOnboardingStatus).mockResolvedValue(empty);
  vi.mocked(userService.saveOnboardingViewings).mockResolvedValue({ ...empty, view_count: 3, saved_count: 3, ready_for_recommendations: true });
});
afterEach(cleanup);

function renderSetup() {
  const onReady = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><HistorySetup user={user} onReady={onReady} /></QueryClientProvider>);
  return onReady;
}

describe("quick history setup", () => {
  it("does not record movie selections until completion and date are explicitly confirmed", async () => {
    const onReady = renderSetup();
    expect(screen.getByRole("button", { name: "Tiếp tục" })).toBeDisabled();
    for (const title of ["One", "Two", "Three"]) fireEvent.click(await screen.findByRole("button", { name: `Chọn ${title}` }));
    expect(userService.saveOnboardingViewings).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    expect(screen.getByRole("button", { name: "Lưu và nhận gợi ý" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Xem phần lớn/ }));
    expect(screen.getByRole("button", { name: "Lưu và nhận gợi ý" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Ngày đã xem cho cả nhóm"), { target: { value: "2021-05-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu và nhận gợi ý" }));
    await waitFor(() => expect(userService.saveOnboardingViewings).toHaveBeenCalledWith([
      { movie_id: "1", completion: "most", watched_date: "2021-05-01" },
      { movie_id: "2", completion: "most", watched_date: "2021-05-01" },
      { movie_id: "3", completion: "most", watched_date: "2021-05-01" },
    ]));
    await waitFor(() => expect(onReady).toHaveBeenCalledOnce());
  });

  it("supports a shared confirmation with an individual correction and rejects future dates", async () => {
    renderSetup();
    fireEvent.click(await screen.findByRole("button", { name: "Chọn One" }));
    fireEvent.click(screen.getByRole("button", { name: "Chọn Two" }));
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục" }));
    fireEvent.click(screen.getByRole("button", { name: /Xem hết/ }));
    fireEvent.change(screen.getByLabelText("Ngày đã xem cho cả nhóm"), { target: { value: "2099-01-01" } });
    expect(screen.getByRole("button", { name: "Lưu và nhận gợi ý" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Ngày đã xem cho cả nhóm"), { target: { value: "2021-05-01" } });
    fireEvent.click(screen.getByText("Chỉnh riêng từng phim (2)"));
    fireEvent.change(await screen.findByLabelText("Mức độ xem Two"), { target: { value: "little" } });
    fireEvent.change(screen.getByLabelText("Ngày xem Two"), { target: { value: "2021-05-02" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu và nhận gợi ý" }));
    await waitFor(() => expect(userService.saveOnboardingViewings).toHaveBeenCalledWith([
      { movie_id: "1", completion: "all", watched_date: "2021-05-01" },
      { movie_id: "2", completion: "little", watched_date: "2021-05-02" },
    ]));
  });

  it("marks movies already in history so a user cannot accidentally add them again", async () => {
    vi.mocked(userService.getOnboardingStatus).mockResolvedValue({ ...empty, view_count: 1, unique_movie_count: 1, already_watched_ids: ["1"] });
    renderSetup();
    fireEvent.click(await screen.findByRole("button", { name: "Thêm phim đã xem" }));
    expect(await screen.findByRole("button", { name: "Chọn One" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Chọn Two" })).not.toBeDisabled();
  });
});
