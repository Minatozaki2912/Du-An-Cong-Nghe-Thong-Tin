import type { Movie } from "./index";

export type SessionModel = "M4";
export interface SessionConfig {
  default_model: SessionModel;
  cohort_users: number;
  train_users: number;
  test_users: number;
  trained_movies: number;
  catalog_movies: number;
  evaluated_sessions: number;
  models: { id: SessionModel; label: string; context: string; sessions: number }[];
}
export interface SessionResult {
  protocol: "dacntt_logged_session_v1";
  source: "kion" | "account";
  user_id: string | null;
  model: SessionModel;
  model_label: string;
  top_k: 5 | 10 | 20;
  prefix_count: number;
  initial_state_count: number;
  state_count: number;
  candidate_count: number;
  completed_steps: number;
  remaining_count: number;
  finished: boolean;
  relevant_count: number | null;
  unknown_candidates_excluded: number;
  next_pick: { movie: Movie; score: number } | null;
  ranked: { movie: Movie; rank: number; watched_pct: number; rating_proxy: number; reward: number; relevant: boolean; state_count_after: number }[];
  input_history: { movie: Movie; timestamp: string; watched_pct: number; included_in_state: boolean }[];
  metrics: Record<string, number> | null;
  verification: { available: boolean; matches: boolean | null; max_metric_difference: number | null };
  history_version?: string;
  prefix_choices?: number[];
  checkpoint_updated: false;
  profile_updated: false;
}
export interface SessionRequest {
  model: "M4";
  top_k: 5 | 10 | 20;
  steps: number;
  finish: boolean;
  prefix_count?: number;
  history_version?: string;
}
