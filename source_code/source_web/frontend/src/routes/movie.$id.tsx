import { createFileRoute } from "@tanstack/react-router";

import MovieDetails from "@/pages/MovieDetails";

export const Route = createFileRoute("/movie/$id")({
  head: () => ({
    meta: [
      { title: "Movie details — CineMatch" },
      { name: "description", content: "Genres, overview, similar titles and where to find the trailer." },
      { property: "og:title", content: "Movie details — CineMatch" },
      { property: "og:description", content: "Explore this title and find similar movies on CineMatch." },
    ],
  }),
  component: MovieRoute,
});

function MovieRoute() {
  const { id } = Route.useParams();
  return <MovieDetails key={id} id={id} />;
}
