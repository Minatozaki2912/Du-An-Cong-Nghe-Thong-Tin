import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Search, SearchX, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Container, EmptyState, ErrorState, PageHeader } from "@/components/common/States";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/services/api";
import { movieService } from "@/services/movieService";
import type { ContentType, SortOption } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/utils/movies";

export interface ExploreSearch {
  q?: string | undefined;
  genre?: string | undefined;
  type?: ContentType | undefined;
  sort?: SortOption | undefined;
}

const ALL = "__all";

export default function Explore({ search }: { search: ExploreSearch }) {
  const navigate = useNavigate({ from: "/explore" });
  const [text, setText] = useState(search.q ?? "");
  const [page, setPage] = useState(1);
  const sort = search.sort ?? "popularity";

  useEffect(() => setText(search.q ?? ""), [search.q]);
  useEffect(() => setPage(1), [search.q, search.genre, search.type, search.sort]);

  // Debounce typing into the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? "") !== text.trim()) {
        navigate({ search: (s) => ({ ...s, q: text.trim() || undefined }), replace: true });
      }
    }, 350);
    return () => clearTimeout(t);
  }, [text, search.q, navigate]);

  const genres = useQuery({ queryKey: ["movies", "genres"], queryFn: movieService.getGenres });
  const movies = useQuery({
    queryKey: ["movies", "list", search, page],
    queryFn: () =>
      movieService.getMovies({
        search: search.q,
        genre: search.genre,
        contentType: search.type,
        sort,
        page,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const update = (patch: Partial<ExploreSearch>) => navigate({ search: (s) => ({ ...s, ...patch }) });
  const hasFilters = Boolean(search.q || search.genre || search.type || search.sort);
  const clear = () => {
    setText("");
    navigate({ search: {} });
  };

  return (
    <>
      <PageHeader
        eyebrow="Explore"
        title="Find your next favourite"
        description="Search by title, narrow by genre, and sort the way you like."
      />
      <Container className="py-8">
        <div className="sticky top-16 z-30 -mx-4 mb-6 border-b border-border bg-card px-4 py-3 sm:mx-0 sm:rounded-lg sm:border">
          <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
            <div className="relative">
              <label htmlFor="explore-search" className="sr-only">
                Search movies by title
              </label>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                id="explore-search"
                type="search"
                autoFocus={Boolean(search.q)}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Search by movie title…"
                className="h-12 w-full rounded-full border border-input bg-card pl-12 pr-4 text-base shadow-soft placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>
            <Select
              value={search.type ?? ALL}
              onValueChange={(v) => update({ type: v === ALL ? undefined : (v as ContentType) })}
            >
              <SelectTrigger className="h-12 min-w-40 rounded-full bg-card px-5" aria-label="Content type">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All types</SelectItem>
                <SelectItem value="Movie">Movies</SelectItem>
                <SelectItem value="TV Show">TV Shows</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => update({ sort: v as SortOption })}>
              <SelectTrigger className="h-12 min-w-48 rounded-full bg-card px-5" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popularity">Most popular</SelectItem>
                <SelectItem value="rating">Highest rated</SelectItem>
                <SelectItem value="title">Title (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="scroll-row mt-4 flex gap-2 overflow-x-auto" role="group" aria-label="Filter by genre">
            {[undefined, ...(genres.data ?? [])].map((g) => {
              const active = search.genre === g;
              return (
                <button
                  key={g ?? "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ genre: g })}
                  className={cn(
                    "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    active
                      ? "border-navy bg-navy text-navy-foreground"
                      : "border-border bg-card text-foreground hover:border-navy/40",
                  )}
                >
                  {g ?? "All genres"}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-5 flex min-h-9 flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {movies.data
              ? `${movies.data.total} ${movies.data.total === 1 ? "title" : "titles"} found`
              : "Loading titles…"}
          </p>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X /> Clear filters
            </Button>
          )}
        </div>

        {movies.isError ? (
          <ErrorState message={getErrorMessage(movies.error)} onRetry={() => movies.refetch()} />
        ) : movies.isLoading || !movies.data ? (
          <MovieGridSkeleton />
        ) : movies.data.items.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No movies match"
            description="Try a different title, or remove a filter to see more movies."
            action={
              <Button variant="cta" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <MovieGrid movies={movies.data.items} />
            {movies.data.hasMore && (
              <div className="mt-12 flex justify-center">
                <Button variant="outline" size="lg" onClick={() => setPage((p) => p + 1)} disabled={movies.isFetching}>
                  {movies.isFetching && <Loader2 className="animate-spin" />} Load more
                </Button>
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
