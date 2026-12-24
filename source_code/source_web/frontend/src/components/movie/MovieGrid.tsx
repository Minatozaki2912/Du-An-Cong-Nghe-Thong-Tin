import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Movie } from "@/types";

import { MovieCard } from "./MovieCard";

export const GRID_CLASS =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4 xl:grid-cols-5";

export function MovieGrid({
  movies,
  renderFooter,
  showFavorites = true,
  showRanks = false,
}: {
  movies: Movie[];
  renderFooter?: (movie: Movie) => ReactNode;
  showFavorites?: boolean;
  showRanks?: boolean;
}) {
  return (
    <div className={GRID_CLASS}>
      {movies.map((m, i) => (
        <MovieCard key={m.id} movie={m} footer={renderFooter?.(m)} showFavorite={showFavorites} rank={showRanks ? i + 1 : undefined} />
      ))}
    </div>
  );
}

export function MovieGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={GRID_CLASS} aria-busy="true" aria-label="Loading movies">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[2/3] w-full rounded-2xl" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
