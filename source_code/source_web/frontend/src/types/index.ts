// Shared TypeScript contracts between the CineMatch UI and the Python FastAPI backend.

export type ContentType = "Movie" | "TV Show";

export interface Movie {
  hasEmbedding?: boolean;
  id: string;
  title: string;
  genres: string[];
  contentType: ContentType;
  /** Optional fields — hidden in the UI when missing. Never fabricated. */
  posterUrl?: string | undefined;
  posterSourceUrl?: string | undefined;
  backdropUrl?: string | undefined;
  releaseYear?: number | undefined;
  rating?: number | undefined; // 0–10 scale when provided by the dataset
  overview?: string | undefined;
  trailerUrl?: string | undefined;
  popularity?: number | undefined;
}

export type SortOption = "popularity" | "rating" | "title";

export interface MovieQuery {
  recommendableOnly?: boolean;
  search?: string | undefined;
  genre?: string | undefined;
  contentType?: ContentType | undefined;
  sort?: SortOption | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface PaginatedMovies {
  items: Movie[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/* ---------- Auth & user ---------- */

export interface User {
  id: string;
  name: string;
  email: string;
  /** Profile identifier used by the recommendation model. */
  profileId: string;
  avatarUrl?: string | undefined;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

/* ---------- Recommendations ---------- */

/** Only the context categories supported by the recommendation project. */
export type TimeContext = "weekday" | "weekend";
export type EngagementLevel = "low" | "medium" | "high";
export type ContextMode = "auto" | "custom";

export interface RecommendationRequest {
  profile_id: string;
  /** Omitted by the UI: the backend uses its configured default model. */
  model?: string | undefined;
  time_context?: TimeContext | undefined;
  engagement_level?: EngagementLevel | undefined;
  top_k: number;
}

export type ViewingCompletion = "all" | "most" | "half" | "little";
export interface OnboardingViewing {
  movie_id: string;
  watched_date: string;
  completion: ViewingCompletion;
}
export interface OnboardingStatus {
  session_ready?: boolean;
  known_movie_count?: number;
  view_count: number;
  unique_movie_count: number;
  positive_history_count: number;
  ready_for_recommendations: boolean;
  already_watched_ids: string[];
}
export interface RecommendationFeedbackSummary {
  rated_count: number;
  liked_count: number;
  disliked_count: number;
  ratings: Record<string, FeedbackType>;
}

export interface RecommendedMovie {
  movie: Movie;
  /** Short, user-friendly explanation when the backend supports it. */
  reason?: string | undefined;
}

/**
 * "personalized": ranked by the backend from the user's own interaction history.
 * "starter": popular titles shown while there is not enough history yet.
 */
export type RecommendationStrategy = "personalized" | "starter";

export interface RecommendationResponse {
  model?: "M4";
  protocol?: "dacntt_catalog";
  candidate_count?: number;
  items: RecommendedMovie[];
  /** How the list was produced. Missing means the backend did not say (treated as personalized). */
  strategy?: RecommendationStrategy | undefined;
  profile_source?: {
    kind: "kion" | "new_user";
    kion_user_id: string | null;
    view_count: number;
    positive_history_count: number;
    embedding: "observed_positive_history_mean";
    input_scope: "all_observed_history";
    known_history_count: number;
    unknown_history_count: number;
  } | undefined;
  /** Context the backend actually used (useful in automatic mode). */
  context_used?: {
    time_context?: TimeContext | undefined;
    engagement_level?: EngagementLevel | undefined;
    mode: ContextMode;
  };
}

export type FeedbackType = "not_interested" | "more_like_this";

export interface FeedbackRequest {
  profile_id: string;
  movie_id: string;
  feedback: FeedbackType;
}

/* ---------- History ---------- */

/**
 * Interaction types. "view" is only used when the backend explicitly records a
 * viewing; opening a details page is a "click", never a "view".
 */
export type InteractionType = "view" | "click" | "favorite" | "rating" | "feedback";

export interface InteractionEvent {
  id: string;
  movie: Movie;
  type: InteractionType;
  timestamp: string;
  /** Actual/reported watch percentage, never inferred from favorites or clicks. */
  watchedPct?: number | undefined;
  source?: "manual" | "onboarding" | undefined;
  timestampPrecision?: "instant" | "day" | undefined;
  watchedDate?: string | null | undefined;
  completion?: ViewingCompletion | null | undefined;
}
