import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Film, Tv } from "lucide-react";
import { useEffect } from "react";

import { Container, EmptyState, ErrorState, SectionHeader } from "@/components/common/States";
import { FavoriteButton } from "@/components/movie/FavoriteButton";
import { LogViewingButton } from "@/components/movie/LogViewingButton";
import { MovieCarousel } from "@/components/movie/MovieCarousel";
import { RatingBadge } from "@/components/movie/MovieCard";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError, getErrorMessage } from "@/services/api";
import { movieService } from "@/services/movieService";
import { userService } from "@/services/userService";
import { trailerSearchUrl } from "@/utils/movies";

export default function MovieDetails({ id }: { id: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const movie = useQuery({ queryKey: ["movies", "detail", id], queryFn: () => movieService.getMovieById(id), retry: false });
  const similar = useQuery({ queryKey: ["movies", "similar", id], queryFn: () => movieService.getSimilar(id) });

  // Record that the user opened this title (a click, not a viewing).
  useEffect(() => {
    if (!user || !movie.data) return;
    userService
      .recordInteraction(user, movie.data.id, "click")
      .then(() => Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", user.id, "history"] }),
        queryClient.invalidateQueries({ queryKey: ["recommendations"] }),
      ]))
      .catch(() => {});
  }, [user, movie.data, queryClient]);

  if (movie.isError) {
    const notFound = movie.error instanceof ApiError && movie.error.status === 404;
    return (
      <Container className="py-24">
        {notFound ? (
          <EmptyState
            icon={Film}
            title="Movie not found"
            description="This title may have been removed or the link is incorrect."
            action={
              <Button asChild variant="cta">
                <Link to="/explore">Explore movies</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState message={getErrorMessage(movie.error)} onRetry={() => movie.refetch()} />
        )}
      </Container>
    );
  }

  const m = movie.data;

  return (
    <>
      <section className="border-b border-border bg-card text-foreground">
        <Container className="py-6 sm:py-8">
          <Button asChild variant="glass" size="sm" className="mb-8">
            <Link to="/explore">
              <ArrowLeft /> Back to Explore
            </Link>
          </Button>
          <div className="grid gap-8 md:grid-cols-[260px_1fr] md:items-end lg:grid-cols-[300px_1fr] lg:gap-12">
            <div className="mx-auto w-44 md:mx-0 md:w-full">
              {m ? <MoviePoster movie={m} size="lg" eager /> : <Skeleton className="aspect-[2/3] w-full bg-navy-foreground/15" />}
              {m?.posterSourceUrl && <a href={m.posterSourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block text-xs text-muted-foreground underline-offset-4 hover:underline">Nguồn poster: Wikipedia</a>}
            </div>
            <div className="max-w-2xl pb-2">
              {!m ? (
                <div className="space-y-4" aria-busy="true">
                  <Skeleton className="h-12 w-3/4 bg-navy-foreground/15" />
                  <Skeleton className="h-5 w-1/2 bg-navy-foreground/15" />
                  <Skeleton className="h-20 w-full bg-navy-foreground/15" />
                </div>
              ) : (
                <>
                  <p className="mb-3 inline-flex items-center gap-1.5 rounded border border-border bg-secondary px-2 py-1 text-xs font-medium text-muted-foreground">
                    {m.contentType === "TV Show" ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
                    {m.contentType}
                  </p>
                  <h1 className="text-2xl font-semibold sm:text-3xl">{m.title}</h1>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                    {m.releaseYear && <span className="text-muted-foreground">{m.releaseYear}</span>}
                    {m.genres.map((g) => (
                      <Link
                        key={g}
                        to="/explore"
                        search={{ genre: g }}
                        className="rounded border border-border px-2 py-0.5 text-muted-foreground hover:bg-secondary"
                      >
                        {g}
                      </Link>
                    ))}
                    <RatingBadge rating={m.rating} />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                    {m.overview ?? "No overview is available for this title yet."}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <FavoriteButton movie={m} variant="full" />
                    <LogViewingButton movie={m} />
                    <Button asChild variant="glass" size="lg">
                      <a href={m.trailerUrl ?? trailerSearchUrl(m)} target="_blank" rel="noopener noreferrer">
                        <ExternalLink /> {m.trailerUrl ? "Watch trailer" : "Find the trailer"}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>

      <section className="pt-14">
        <Container>
          <SectionHeader eyebrow="You might also like" title="Similar movies" />
          {similar.isError ? (
            <ErrorState message={getErrorMessage(similar.error)} onRetry={() => similar.refetch()} />
          ) : similar.data && similar.data.length === 0 ? (
            <p className="text-muted-foreground">No similar titles found yet.</p>
          ) : (
            <MovieCarousel movies={similar.data} isLoading={similar.isLoading} label="Similar movies" />
          )}
        </Container>
      </section>
    </>
  );
}
