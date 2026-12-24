import { createFileRoute } from "@tanstack/react-router";

import ForYou from "@/pages/ForYou";

export const Route = createFileRoute("/for-you")({
  head: () => ({
    meta: [
      { title: "Movies Picked for You — CineMatch" },
      { name: "description", content: "Personalized movie recommendations that adapt to weekday or weekend and how engaged you feel." },
      { property: "og:title", content: "Movies Picked for You — CineMatch" },
      { property: "og:description", content: "Personalized movie recommendations that adapt to weekday or weekend and how engaged you feel." },
    ],
  }),
  component: ForYou,
});
