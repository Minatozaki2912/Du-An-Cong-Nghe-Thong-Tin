import { createFileRoute } from "@tanstack/react-router";

import Favorites from "@/pages/Favorites";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Favorites — CineMatch" },
      { name: "description", content: "Your personal watchlist of saved movies." },
      { property: "og:title", content: "Favorites — CineMatch" },
      { property: "og:description", content: "Your personal watchlist of saved movies." },
    ],
  }),
  component: Favorites,
});
