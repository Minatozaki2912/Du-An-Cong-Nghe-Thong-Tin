import { createFileRoute } from "@tanstack/react-router";

import About from "@/pages/About";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the project — CineMatch" },
      { name: "description", content: "How CineMatch uses context-aware recommendations to help you find a movie." },
      { property: "og:title", content: "About the project — CineMatch" },
      { property: "og:description", content: "How CineMatch uses context-aware recommendations to help you find a movie." },
    ],
  }),
  component: About,
});
