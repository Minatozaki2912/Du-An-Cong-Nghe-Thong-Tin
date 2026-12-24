import { MOCK_MOVIES } from "@/data/mockMovies";
import { mockStore } from "@/data/mockStore";
import type {
  ContextMode,
  EngagementLevel,
  FeedbackRequest,
  Movie,
  RecommendationRequest,
  RecommendationResponse,
  TimeContext,
  User,
} from "@/types";
import { sortMovies } from "@/utils/movies";

import { GENRE_PREFERENCES_SUPPORTED, USE_MOCK, apiRequest, mockDelay } from "./api";
import { findMockMovie, normalizeMovie } from "./movieService";

/** The only context categories supported by the recommendation project. */
export const TIME_CONTEXTS: { value: TimeContext; label: string }[] = [
  { value: "weekday", label: "Weekday" },
  { value: "weekend", label: "Weekend" },
];

export const ENGAGEMENT_LEVELS: { value: EngagementLevel; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const DEFAULT_TOP_K = 12;

export interface ContextSelection {
  timeContext: TimeContext;
  engagementLevel: EngagementLevel;
}

/**
 * Builds the request body for the FastAPI backend.
 * - Automatic mode sends no context: the backend determines it.
 * - The model is never chosen by the user; the backend uses its default.
 */
export function buildRecommendationRequest(
  profileId: string,
  mode: ContextMode,
  context: ContextSelection,
  topK = DEFAULT_TOP_K,
): RecommendationRequest {
  const request: RecommendationRequest = { profile_id: profileId, top_k: topK };
  if (USE_MOCK && mode === "custom") {
    request.time_context = context.timeContext;
    request.engagement_level = context.engagementLevel;
  }
  return request;
}

/* Mock ranking used only when the API endpoint is not configured. */

const CONTEXT_GENRES: Record<TimeContext | EngagementLevel, string[]> = {
  weekend: ["Sci-Fi", "Drama", "Action", "Fantasy"],
  weekday: ["Comedy", "Animation", "Romance", "Documentary"],
  low: ["Comedy", "Animation", "Documentary"],
  medium: [],
  high: ["Drama", "Thriller", "Sci-Fi"],
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h % 1000) / 1000;
}

function mockRecommend(req: RecommendationRequest): RecommendationResponse {
  const profile = mockStore.updateProfile(req.profile_id, (p) => {
    p.refreshCount += 1;
  });

  const isAuto = !req.time_context && !req.engagement_level;
  const day = new Date().getDay();
  const time: TimeContext = req.time_context ?? (day === 0 || day === 6 ? "weekend" : "weekday");
  const engagement: EngagementLevel =
    req.engagement_level ??
    (profile.history.length >= 8 ? "high" : profile.history.length >= 3 ? "medium" : "low");

  const seedIds = [...profile.favorites, ...profile.likedMovieIds];
  const seeds = seedIds.map((id) => findMockMovie(id)).filter((m): m is Movie => Boolean(m));
  const excluded = new Set([...profile.favorites, ...profile.notInterested]);
  const contextGenres = [...CONTEXT_GENRES[time], ...CONTEXT_GENRES[engagement]];

  const ranked = MOCK_MOVIES.filter((m) => !excluded.has(m.id))
    .map((movie) => {
      const seed = seeds.find((s) => s.genres.some((g) => movie.genres.includes(g)));
      const tasteMatch = seeds.reduce(
        (n, s) => n + s.genres.filter((g) => movie.genres.includes(g)).length,
        0,
      );
      const contextMatch = movie.genres.filter((g) => contextGenres.includes(g)).length;
      const lowFit = engagement === "low" && movie.contentType === "TV Show" ? 1 : 0;
      const order =
        tasteMatch * 1.5 + contextMatch * 2 + lowFit + hash(movie.id + profile.refreshCount) * 2.5;
      let reason: string;
      if (seed && tasteMatch >= 2) reason = `Because you liked ${seed.title}`;
      else if (contextMatch > 0 && time === "weekend") reason = "A good fit for your weekend";
      else if (contextMatch > 0 && engagement === "low") reason = "Easy to enjoy without much commitment";
      else if (contextMatch > 0 && engagement === "high") reason = "For when you want to get fully absorbed";
      else if (contextMatch > 0) reason = "Fits nicely into a weekday evening";
      else reason = "Popular with viewers who share your taste";
      return { movie, reason, order };
    })
    .sort((a, b) => b.order - a.order)
    .slice(0, req.top_k)
    .map(({ movie, reason }) => ({ movie, reason }));

  return {
    items: ranked,
    strategy: "personalized",
    context_used: { time_context: time, engagement_level: engagement, mode: isAuto ? "auto" : "custom" },
  };
}

/** Label for popularity-based starter recommendations. */
export function starterReason(movie: Movie, genres: string[]): string {
  const match = movie.genres.find((g) => genres.includes(g));
  return match ? `Popular in ${match}` : "Popular on CineMatch";
}

function mockStarter(profileId: string, topK: number, genres: string[]): RecommendationResponse {
  const profile = mockStore.getProfile(profileId);
  const excluded = new Set([...profile.favorites, ...profile.notInterested]);
  const popular = sortMovies(
    MOCK_MOVIES.filter((m) => !excluded.has(m.id)),
    "popularity",
  );
  const inGenres = genres.length ? popular.filter((m) => m.genres.some((g) => genres.includes(g))) : [];
  const rest = popular.filter((m) => !inGenres.includes(m));
  return {
    strategy: "starter",
    items: [...inGenres, ...rest].slice(0, topK).map((movie) => ({ movie, reason: starterReason(movie, genres) })),
  };
}

export const recommendationService = {
  /**
   * Starter picks for users without enough history: popular titles from the catalog,
   * optionally narrowed to favorite genres when the backend supports preferences.
   */
  async getStarterPicks(profileId: string, topK = DEFAULT_TOP_K, genres: string[] = []): Promise<RecommendationResponse> {
    const usable = GENRE_PREFERENCES_SUPPORTED ? genres : [];
    if (USE_MOCK) {
      await mockDelay(500);
      return mockStarter(profileId, topK, usable);
    }
    return recommendationService.getRecommendations({ profile_id: profileId, top_k: topK });
  },

  async getRecommendations(req: RecommendationRequest): Promise<RecommendationResponse> {
    if (USE_MOCK) {
      await mockDelay(700);
      return mockRecommend(req);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any>("/recommendations", { method: "POST", auth: true, body: req });
    return {
      context_used: data.context_used,
      model: data.model,
      protocol: data.protocol,
      candidate_count: data.candidate_count,
      profile_source: data.profile_source,
      strategy: data.strategy === "starter" ? "starter" : "personalized",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      items: (data.items ?? []).map((item: any) => ({
        movie: normalizeMovie(item.movie ?? item),
        reason: item.reason ?? item.explanation ?? undefined,
      })),
    };
  },

  async sendFeedback(req: FeedbackRequest): Promise<void> {
    if (USE_MOCK) {
      await mockDelay(250);
      mockStore.updateProfile(req.profile_id, (p) => {
        if (req.feedback === "not_interested" && !p.notInterested.includes(req.movie_id)) {
          p.notInterested.push(req.movie_id);
        }
        if (req.feedback === "more_like_this" && !p.likedMovieIds.includes(req.movie_id)) {
          p.likedMovieIds.push(req.movie_id);
        }
      });
      return;
    }
    await apiRequest("/recommendations/feedback", { method: "POST", auth: true, body: req });
  },
};

export function forUser(user: User, mode: ContextMode, context: ContextSelection, topK?: number) {
  return buildRecommendationRequest(user.profileId, mode, context, topK);
}
