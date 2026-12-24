import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { Movie } from "@/types";

import { MovieCard } from "./MovieCard";

export function MovieCarousel({
  movies,
  isLoading,
  label,
}: {
  movies?: Movie[] | undefined;
  isLoading?: boolean | undefined;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="scroll-row -mx-4 flex gap-5 overflow-x-auto px-4 pb-4 pt-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        {isLoading || !movies
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-40 shrink-0 sm:w-48">
                <Skeleton className="aspect-[2/3] w-full rounded-2xl" />
                <Skeleton className="mt-3 h-4 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </div>
            ))
          : movies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} className="w-40 shrink-0 snap-start sm:w-48" />
            ))}
      </div>
      <div className="pointer-events-none absolute -top-16 right-0 hidden gap-2 md:flex">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`Scroll ${label} left`}
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-navy shadow-soft transition-colors hover:bg-secondary"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`Scroll ${label} right`}
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-navy shadow-soft transition-colors hover:bg-secondary"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
