import { createFileRoute } from "@tanstack/react-router";

import Explore, { type ExploreSearch } from "@/pages/Explore";
import type { ContentType, SortOption } from "@/types";

const SORTS: SortOption[] = ["popularity", "rating", "title"];
const TYPES: ContentType[] = ["Movie", "TV Show"];

export const Route = createFileRoute("/explore")({
  validateSearch: (s: Record<string, unknown>): ExploreSearch => ({
    q: typeof s["q"] === "string" && s["q"] ? s["q"] : undefined,
    genre: typeof s["genre"] === "string" && s["genre"] ? s["genre"] : undefined,
    type: TYPES.includes(s["type"] as ContentType) ? (s["type"] as ContentType) : undefined,
    sort: SORTS.includes(s["sort"] as SortOption) ? (s["sort"] as SortOption) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Explore Movies — CineMatch" },
      { name: "description", content: "Search movies by title, filter by genre or type, and sort by popularity, rating or title." },
      { property: "og:title", content: "Explore Movies — CineMatch" },
      { property: "og:description", content: "Search and filter the CineMatch movie catalog." },
    ],
  }),
  component: ExploreRoute,
});

function ExploreRoute() {
  const search = Route.useSearch();
  return <Explore search={search} />;
}
