import { mockStore } from "@/data/mockStore";
import type { InteractionEvent, InteractionType, Movie, OnboardingStatus, OnboardingViewing, RecommendationFeedbackSummary, User } from "@/types";

import { USE_MOCK, apiRequest, mockDelay } from "./api";
import { findMockMovie, normalizeMovie } from "./movieService";

export const userService = {
  async getOnboardingStatus(): Promise<OnboardingStatus> {
    return apiRequest("/users/me/onboarding", { auth: true });
  },
  async saveOnboardingViewings(items: OnboardingViewing[]): Promise<OnboardingStatus & { saved_count: number }> {
    return apiRequest("/users/me/onboarding/viewings", { method: "POST", auth: true, body: { items } });
  },
  async getRecommendationFeedback(): Promise<RecommendationFeedbackSummary> {
    return apiRequest("/users/me/recommendation-feedback", { auth: true });
  },
  async getFavorites(user: User): Promise<Movie[]> {
    if (USE_MOCK) {
      await mockDelay(250);
      return mockStore
        .getProfile(user.profileId)
        .favorites.map((id) => findMockMovie(id))
        .filter((m): m is Movie => Boolean(m));
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any[]>("/users/me/favorites", { auth: true });
    return data.map(normalizeMovie);
  },

  async addFavorite(user: User, movieId: string): Promise<void> {
    if (USE_MOCK) {
      await mockDelay(200);
      mockStore.updateProfile(user.profileId, (p) => {
        if (!p.favorites.includes(movieId)) p.favorites.unshift(movieId);
      });
      mockStore.addEvent(user.profileId, movieId, "favorite");
      return;
    }
    await apiRequest("/users/me/favorites", { method: "POST", auth: true, body: { movie_id: movieId } });
  },

  async removeFavorite(user: User, movieId: string): Promise<void> {
    if (USE_MOCK) {
      await mockDelay(200);
      mockStore.updateProfile(user.profileId, (p) => {
        p.favorites = p.favorites.filter((id) => id !== movieId);
      });
      return;
    }
    await apiRequest(`/users/me/favorites/${encodeURIComponent(movieId)}`, {
      method: "DELETE",
      auth: true,
    });
  },

  async getHistory(user: User): Promise<InteractionEvent[]> {
    if (USE_MOCK) {
      await mockDelay(300);
      return mockStore
        .getProfile(user.profileId)
        .history.map((e): InteractionEvent | null => {
          const movie = findMockMovie(e.movieId);
          return movie ? { id: e.id, movie, type: e.type, timestamp: e.timestamp, watchedPct: e.watchedPct } : null;
        })
        .filter((e): e is InteractionEvent => e !== null);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any[]>("/users/me/history", { auth: true });
    return data.map((e) => ({ ...e, watchedPct: e.watchedPct ?? undefined, movie: normalizeMovie(e.movie) }));
  },

  /** Records an interaction. Opening a details page is a "click", not a viewing. */
  async recordInteraction(user: User, movieId: string, type: Exclude<InteractionType, "view" | "feedback">): Promise<void> {
    if (USE_MOCK) {
      const recent = mockStore.getProfile(user.profileId).history[0];
      // Avoid duplicate entries when the same page is reopened right away.
      if (recent && recent.movieId === movieId && recent.type === type) return;
      mockStore.addEvent(user.profileId, movieId, type);
      return;
    }
    await apiRequest("/users/me/interactions", {
      method: "POST",
      auth: true,
      body: { movie_id: movieId, type },
    });
  },

  async recordViewing(user: User, movieId: string, viewing: { watchedAt: string; watchedPct: number }): Promise<void> {
    if (USE_MOCK) {
      mockStore.addEvent(user.profileId, movieId, "view", viewing);
      return;
    }
    await apiRequest("/users/me/interactions", {
      method: "POST", auth: true,
      body: { movie_id: movieId, type: "view", watched_at: viewing.watchedAt, watched_pct: viewing.watchedPct },
    });
  },

  /** Onboarding preferences, gated by GENRE_PREFERENCES_SUPPORTED. */
  async getGenrePreferences(user: User): Promise<string[]> {
    if (USE_MOCK) {
      await mockDelay(150);
      return mockStore.getProfile(user.profileId).genrePreferences ?? [];
    }
    const data = await apiRequest<{ genres?: string[] }>("/users/me/preferences", { auth: true });
    return data.genres ?? [];
  },

  async saveGenrePreferences(user: User, genres: string[]): Promise<void> {
    if (USE_MOCK) {
      await mockDelay(250);
      mockStore.updateProfile(user.profileId, (p) => {
        p.genrePreferences = genres;
      });
      return;
    }
    await apiRequest("/users/me/preferences", { method: "PUT", auth: true, body: { genres } });
  },

  async updateProfile(user: User, patch: { name: string }): Promise<User> {
    if (USE_MOCK) {
      await mockDelay(300);
      mockStore.updateUser(user.id, { name: patch.name.trim() });
      return { ...user, name: patch.name.trim() };
    }
    return apiRequest<User>("/users/me", { method: "PATCH", auth: true, body: patch });
  },
};
