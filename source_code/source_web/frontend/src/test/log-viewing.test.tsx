import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@/types";
import { LogViewingButton } from "@/components/movie/LogViewingButton";

const mocks = vi.hoisted(() => ({
  user: { id: "u1", profileId: "local:u1", name: "Viewer", email: "viewer@example.test", createdAt: "2021-01-01" } as User | null,
  recordViewing: vi.fn(), navigate: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/services/userService", () => ({ userService: { recordViewing: mocks.recordViewing } }));
vi.mock("@/services/api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/services/api")>(), VIEWING_HISTORY_SUPPORTED: true,
}));

const movie = { id: "2508", title: "Search Party", genres: [], contentType: "Movie" as const };

function showForm() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(<QueryClientProvider client={client}><LogViewingButton movie={movie} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Log a viewing" }));
  return invalidate;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.user = { id: "u1", profileId: "local:u1", name: "Viewer", email: "viewer@example.test", createdAt: "2021-01-01" };
  mocks.recordViewing.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("manual viewing entry", () => {
  it("sends the selected viewing time and percent, then refreshes history and picks", async () => {
    const invalidate = showForm();
    expect(screen.getByRole("button", { name: "Save viewing" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("When did you watch it?"), { target: { value: "2021-05-14T20:30" } });
    fireEvent.change(screen.getByLabelText("Percentage watched"), { target: { value: "80" } });
    fireEvent.submit(screen.getByRole("dialog").querySelector("form")!);
    await waitFor(() => expect(mocks.recordViewing).toHaveBeenCalledWith(mocks.user, "2508", {
      watchedAt: new Date(2021, 4, 14, 20, 30).toISOString(), watchedPct: 80,
    }));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["user", "u1", "history"] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["recommendations"] });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not record a future viewing", () => {
    showForm();
    fireEvent.change(screen.getByLabelText("When did you watch it?"), { target: { value: "2099-01-01T12:00" } });
    fireEvent.change(screen.getByLabelText("Percentage watched"), { target: { value: "80" } });
    fireEvent.submit(screen.getByRole("dialog").querySelector("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent("Choose when you watched");
    expect(mocks.recordViewing).not.toHaveBeenCalled();
  });

  it("requires login before opening a viewing form", () => {
    mocks.user = null;
    showForm();
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/login", search: { redirect: window.location.pathname } });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.recordViewing).not.toHaveBeenCalled();
  });
});
