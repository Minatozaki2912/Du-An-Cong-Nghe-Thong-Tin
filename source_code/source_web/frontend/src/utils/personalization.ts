/**
 * Decides whether a user has enough recorded activity for personalized picks.
 * This only gates which screen the UI shows — all ranking happens in the Python backend.
 */

import type { InteractionEvent } from "@/types";

/** Recorded viewings needed before asking the backend for personalized picks. */
export const MIN_INTERACTIONS_FOR_PERSONALIZATION = 3;

export function countRecordedViews(events: InteractionEvent[]): number {
  return events.filter((event) => event.type === "view" && typeof event.watchedPct === "number"
    && Number.isFinite(event.watchedPct) && event.watchedPct >= 0 && event.watchedPct <= 100).length;
}

export type PersonalizationStage = "new" | "personalized";

export function getPersonalizationStage(
  interactionCount: number,
  minimum = MIN_INTERACTIONS_FOR_PERSONALIZATION,
): PersonalizationStage {
  return interactionCount >= minimum ? "personalized" : "new";
}

export function interactionsRemaining(
  interactionCount: number,
  minimum = MIN_INTERACTIONS_FOR_PERSONALIZATION,
): number {
  return Math.max(0, minimum - interactionCount);
}
