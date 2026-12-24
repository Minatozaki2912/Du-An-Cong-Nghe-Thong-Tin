import { createFileRoute } from "@tanstack/react-router";

import Register from "@/pages/Register";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create an account — CineMatch" },
      { name: "description", content: "Join CineMatch for free to save favorites and get personal movie picks." },
      { property: "og:title", content: "Create an account — CineMatch" },
      { property: "og:description", content: "Join CineMatch for free to save favorites and get personal movie picks." },
    ],
  }),
  component: Register,
});
