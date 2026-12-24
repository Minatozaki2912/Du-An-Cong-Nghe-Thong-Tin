import { createFileRoute } from "@tanstack/react-router";

import History from "@/pages/History";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "History — CineMatch" },
      { name: "description", content: "Titles you have opened, saved or interacted with." },
      { property: "og:title", content: "History — CineMatch" },
      { property: "og:description", content: "Titles you have opened, saved or interacted with." },
    ],
  }),
  component: History,
});
