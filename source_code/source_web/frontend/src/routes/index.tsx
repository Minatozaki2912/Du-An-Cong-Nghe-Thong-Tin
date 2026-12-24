import { createFileRoute } from "@tanstack/react-router";

import Home from "@/pages/Home";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CineMatch — Discover movies picked for you" },
      { name: "description", content: "Browse trending films, explore genres and get movie picks that fit your taste and your moment." },
      { property: "og:title", content: "CineMatch — Discover movies picked for you" },
      { property: "og:description", content: "Browse trending films and get context-aware movie recommendations." },
    ],
  }),
  component: Home,
});
