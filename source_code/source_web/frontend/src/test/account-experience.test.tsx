import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AccountExperience } from "@/components/recommendation/AccountExperience";
import { useRecommendations } from "@/hooks/useRecommendations";
import type { User } from "@/types";

vi.mock("@/services/api", () => ({ SESSION_DEMO_SUPPORTED: true, QUICK_ONBOARDING_SUPPORTED: false, getErrorMessage: () => "error" }));
vi.mock("@/hooks/useRecommendations", () => ({
  usePersonalization: () => ({ stage: "returning", interactionCount: 12, historyVersion: "all-12-views" }),
  useRecommendations: vi.fn(() => ({ data: { strategy: "personalized", candidate_count: 7494, items: [], profile_source: { view_count: 12, positive_history_count: 10, unknown_history_count: 0 } } })),
}));
vi.mock("@/components/recommendation/QuickHistorySetup", () => ({ HistorySetup: () => <div>History chooser</div> }));
vi.mock("@/components/recommendation/SessionExperiment", () => ({ SessionExperiment: () => <div>Separate retrospective test</div> }));
vi.mock("@/components/movie/MovieGrid", () => ({ MovieGrid: () => <div>Movies</div>, MovieGridSkeleton: () => <div>Loading</div> }));
vi.mock("@/components/recommendation/RecommendationActions", () => ({ RecommendationActions: () => null }));

const user: User = { id: "new", profileId: "local:new", name: "Viewer", email: "new@example.test", createdAt: "2026-11-01" };
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function setup() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AccountExperience user={user} /></QueryClientProvider>);
}

describe("new account recommendations", () => {
  it("shows full-history recommendations immediately and keeps retrospective testing closed", async () => {
    setup();
    expect(screen.getByRole("heading", { name: "Gợi ý phim dành cho bạn" })).toBeInTheDocument();
    expect(screen.getByText(/Đã đọc toàn bộ 12 phim/)).toBeInTheDocument();
    expect(screen.queryByText("Separate retrospective test")).not.toBeInTheDocument();
    expect(useRecommendations).toHaveBeenCalledWith("auto", expect.anything(), 10, true, "all-12-views");
    fireEvent.click(screen.getByText("Kiểm thử hồi cứu từ lịch sử · tùy chọn"));
    expect(await screen.findByText("Separate retrospective test")).toBeInTheDocument();
  });

  it("changes top K without discarding the complete history version", () => {
    setup();
    fireEvent.change(screen.getByLabelText("Số phim gợi ý"), { target: { value: "20" } });
    expect(useRecommendations).toHaveBeenLastCalledWith("auto", expect.anything(), 20, true, "all-12-views");
  });
});
