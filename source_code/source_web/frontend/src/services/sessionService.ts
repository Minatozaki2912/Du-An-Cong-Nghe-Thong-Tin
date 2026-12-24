import type { SessionConfig, SessionRequest, SessionResult } from "@/types/session";
import { apiRequest } from "./api";

export const sessionService = {
  config: () => apiRequest<SessionConfig>("/demo/session/config"),
  users: (search = "") => apiRequest<{ items: { id: string; prefix_count: number; candidate_count: number }[]; total: number }>("/demo/session/users", { query: { search } }),
  kion: (userId: string, request: SessionRequest) => apiRequest<SessionResult>("/demo/session/kion", { method: "POST", body: { user_id: userId, ...request } }),
  account: (profileId: string, request: SessionRequest) => apiRequest<SessionResult>("/users/me/session", { method: "POST", auth: true, body: { profile_id: profileId, ...request } }),
};
