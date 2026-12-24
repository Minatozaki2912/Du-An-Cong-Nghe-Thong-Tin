import { Film } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { Movie } from "@/types";

/**
 * Dataset poster with a fallback placeholder for missing images.
 */
export function MoviePoster({
  movie,
  className,
  size = "md",
  eager = false,
}: {
  movie: Movie;
  className?: string;
  size?: "md" | "lg";
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (movie.posterUrl && !failed) {
    return (
      <img
        src={movie.posterUrl}
        alt={`Poster for ${movie.title}`}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className={cn("aspect-[2/3] w-full object-cover", className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`${movie.title} — poster not available`}
      data-tone={[...movie.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 3}
      className={cn(
        "poster-cover relative flex aspect-[2/3] w-full flex-col justify-between overflow-hidden p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-[0.65rem] uppercase tracking-widest text-white/70"><Film className="h-4 w-4" aria-hidden /><span>{movie.contentType === "TV Show" ? "Series" : "Cinema"}</span></div>
      <Film className="pointer-events-none absolute left-1/2 top-[38%] h-12 w-12 -translate-x-1/2 text-white/10" aria-hidden />
      <div className="relative space-y-2">
        <div className="h-0.5 w-7 bg-[#d5ba87]" aria-hidden />
        <p
          className={cn(
            "font-sans font-semibold leading-snug",
            size === "lg" ? "text-2xl" : "text-base",
          )}
        >
          {movie.title}
        </p>
        {movie.releaseYear && <p className="text-xs text-white/65">{movie.releaseYear}</p>}
      </div>
    </div>
  );
}
