import { describe, expect, it } from "vitest";

import { buildRecommendationRequest } from "@/services/recommendationService";
import { interactionLabel } from "@/utils/history";
import { countRecordedViews, getPersonalizationStage, interactionsRemaining } from "@/utils/personalization";
import type { InteractionEvent, InteractionType } from "@/types";

describe("personalization stage", () => {
  it("only counts viewings with a real percentage, not favorites, clicks or likes", () => {
    const event = (type: InteractionType, watchedPct?: number): InteractionEvent => ({
      id: type, type, watchedPct, timestamp: "2021-05-14T05:00:00Z",
      movie: { id: "2508", title: "Search Party", genres: [], contentType: "Movie" },
    });
    const interactions = [event("favorite"), event("click"), event("feedback"), event("view"),
      event("view", 0), event("view", 80), event("view", 100), event("view", 101), event("view", NaN)];
    expect(countRecordedViews(interactions)).toBe(3);
    expect(countRecordedViews(interactions.slice(0, 4))).toBe(0);
  });
  it("treats a user with no recorded activity as new", () => {
    expect(getPersonalizationStage(0)).toBe("new");
  });

  it("keeps a user with 2 activities on starter picks", () => {
    expect(getPersonalizationStage(2)).toBe("new");
    expect(interactionsRemaining(2)).toBe(1);
  });

  it("switches to personalized picks at 3 activities", () => {
    expect(getPersonalizationStage(3)).toBe("personalized");
    expect(interactionsRemaining(3)).toBe(0);
  });
});

describe("recommendation request", () => {
  it("sends no context in automatic mode so the backend decides", () => {
    const req = buildRecommendationRequest("7", "auto", { timeContext: "weekend", engagementLevel: "high" });
    expect(req).toEqual({ profile_id: "7", top_k: 12 });
  });

  it("lets M4 derive context from history rather than injecting a future viewing context", () => {
    const req = buildRecommendationRequest("7", "custom", { timeContext: "weekend", engagementLevel: "low" });
    expect(req.time_context).toBeUndefined();
    expect(req.engagement_level).toBeUndefined();
  });

  it("never picks a model on the user's behalf", () => {
    const req = buildRecommendationRequest("7", "custom", { timeContext: "weekday", engagementLevel: "medium" });
    expect(req.model).toBeUndefined();
  });

  it("keeps the signed-in profile and K without legacy candidate sampling", () => {
    const req = buildRecommendationRequest("local:account", "auto", { timeContext: "weekday", engagementLevel: "medium" }, 20);
    expect(req).toEqual({ profile_id: "local:account", top_k: 20 });
  });
});

describe("history labels", () => {
  it("does not describe opening a details page as watching", () => {
    expect(interactionLabel("click")).toBe("Opened details");
  });
});
