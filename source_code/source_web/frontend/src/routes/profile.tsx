import { createFileRoute } from "@tanstack/react-router";

import Profile from "@/pages/Profile";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — CineMatch" },
      { name: "description", content: "Your CineMatch account details and settings." },
      { property: "og:title", content: "Profile — CineMatch" },
      { property: "og:description", content: "Your CineMatch account details and settings." },
    ],
  }),
  component: Profile,
});
