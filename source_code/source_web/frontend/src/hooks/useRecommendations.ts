import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/contexts/AuthContext";
import { GENRE_PREFERENCES_SUPPORTED, VIEWING_HISTORY_SUPPORTED } from "@/services/api";
import {
  buildRecommendationRequest,
  recommendationService,
  type ContextSelection,
} from "@/services/recommendationService";
import { userService } from "@/services/userService";
import type { ContextMode } from "@/types";
import { countRecordedViews, getPersonalizationStage, interactionsRemaining } from "@/utils/personalization";

/** Backend recommendations, enabled when viewing history is sufficient. */
export function useRecommendations(mode: ContextMode, context: ContextSelection, topK?: number, enabled = true, historyVersion?: string) {
  const { user } = useAuth();
  const request = user ? buildRecommendationRequest(user.profileId, mode, context, topK) : null;

  return useQuery({
    queryKey: ["recommendations", "personalized", request, historyVersion],
    queryFn: () => recommendationService.getRecommendations(request!),
    enabled: Boolean(request) && enabled,
    staleTime: 60_000,
  });
}

/**
 * Reads the signed-in user's recorded interactions from the backend and decides
 * whether they are a new user (starter picks) or ready for personalized picks.
 * Shares its cache with the History page so new activity updates both.
 */
export function usePersonalization() {
  const { user } = useAuth();
  const history = useQuery({
    queryKey: ["user", user?.id, "history"],
    queryFn: () => userService.getHistory(user!),
    enabled: Boolean(user),
  });
  const interactionCount = VIEWING_HISTORY_SUPPORTED ? countRecordedViews(history.data ?? []) : history.data?.length ?? 0;

  return {
    isLoading: history.isLoading,
    isError: history.isError,
    error: history.error,
    refetch: history.refetch,
    interactionCount,
    historyVersion: history.data?.filter((event) => event.type === "view").map((event) => `${event.id}:${event.timestamp}:${event.watchedPct}`).join("|"),
    remaining: interactionsRemaining(interactionCount),
    stage: history.data ? getPersonalizationStage(interactionCount) : undefined,
  };
}

export function useGenrePreferences() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["user", user?.id, "preferences"],
    queryFn: () => userService.getGenrePreferences(user!),
    enabled: Boolean(user) && GENRE_PREFERENCES_SUPPORTED,
  });
}

/** Popular starter picks for users who don't have enough history yet. */
export function useStarterPicks(topK?: number, enabled = true) {
  const { user } = useAuth();
  const prefs = useGenrePreferences();
  const genres = prefs.data ?? [];
  const prefsSettled = !GENRE_PREFERENCES_SUPPORTED || !prefs.isLoading;

  return useQuery({
    queryKey: ["recommendations", "starter", user?.profileId, topK, genres],
    queryFn: () => recommendationService.getStarterPicks(user!.profileId, topK, genres),
    enabled: Boolean(user) && enabled && prefsSettled,
    staleTime: 60_000,
  });
}
