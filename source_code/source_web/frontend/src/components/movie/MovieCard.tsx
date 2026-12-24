import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { Movie } from "@/types";
import { formatRating } from "@/utils/movies";

import { FavoriteButton } from "./FavoriteButton";
import { MoviePoster } from "./MoviePoster";

export function RatingBadge({ rating, className }: { rating?: number | undefined; className?: string | undefined }) {
  const value = formatRating(rating);
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-semibold text-gold-foreground",
        className,
      )}
      aria-label={`Rated ${value} out of 10`}
    >
      <Star className="h-3 w-3 fill-gold text-gold" aria-hidden /> {value}
    </span>
  );
}

export function MovieCard({
  movie,
  className,
  footer,
  showFavorite = true,
  rank,
}: {
  movie: Movie;
  className?: string;
  /** Extra content under the card (e.g. a recommendation reason or actions). */
  footer?: ReactNode;
  showFavorite?: boolean;
  rank?: number | undefined;
}) {
  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden rounded-xl bg-card shadow-card ring-1 ring-black/5 transition-shadow hover:shadow-lift">
        <Link
          to="/movie/$id"
          params={{ id: movie.id }}
          className="block rounded-2xl focus-visible:outline-offset-4"
          aria-label={`${movie.title}${movie.releaseYear ? ` (${movie.releaseYear})` : ""} — view details`}
        >
          <MoviePoster movie={movie} className="rounded-lg" />
        </Link>
        {showFavorite && <FavoriteButton movie={movie} className="absolute right-2.5 top-2.5" />}
        {rank !== undefined && <span className="absolute left-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-lg border border-white/20 bg-navy-deep/90 text-xs font-semibold text-white" aria-label={`Hạng ${rank}`}>{String(rank).padStart(2, "0")}</span>}
        {rank === undefined && movie.contentType === "TV Show" && movie.posterUrl && (
          <span className="absolute left-2.5 top-2.5 rounded border border-border bg-card px-2 py-0.5 text-[0.7rem] font-medium text-foreground">
            Series
          </span>
        )}
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-sans text-[0.98rem] font-semibold leading-snug text-foreground">
            <Link to="/movie/$id" params={{ id: movie.id }} className="hover:text-burgundy" tabIndex={-1}>
              {movie.title}
            </Link>
          </h3>
          <RatingBadge rating={movie.rating} className="shrink-0" />
        </div>
        <p className="text-sm text-muted-foreground">
          {[movie.releaseYear, movie.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}
        </p>
        {footer}
      </div>
    </article>
  );
}
