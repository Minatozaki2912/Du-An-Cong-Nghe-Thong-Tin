import type { InteractionType } from "@/types";

/**
 * Human-readable labels for interaction events.
 * Only a "view" event is described as watched — a click is never presented as a viewing.
 */
export const INTERACTION_LABELS: Record<InteractionType, string> = {
  view: "Watched",
  click: "Opened details",
  favorite: "Added to Favorites",
  rating: "Rated",
  feedback: "Asked for more like this",
};

export function interactionLabel(type: InteractionType): string {
  return INTERACTION_LABELS[type] ?? "Interacted";
}
