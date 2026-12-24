import { useNavigate } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";
import type { Movie } from "@/types";

export function FavoriteButton({
  movie,
  variant = "icon",
  className,
}: {
  movie: Movie;
  variant?: "icon" | "full";
  className?: string;
}) {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const saved = isFavorite(movie.id);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast("Log in to save favorites", { description: "Create a free account to build your watchlist." });
      navigate({ to: "/login", search: { redirect: window.location.pathname } });
      return;
    }
    toggleFavorite(movie);
  };

  const label = saved ? `Remove ${movie.title} from Favorites` : `Add ${movie.title} to Favorites`;

  if (variant === "full") {
    return (
      <Button
        variant={saved ? "outline" : "cta"}
        size="lg"
        onClick={onClick}
        aria-pressed={saved}
        className={className}
      >
        <Heart className={cn(saved && "fill-burgundy text-burgundy")} />
        {saved ? "In your Favorites" : "Add to Favorites"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:text-burgundy",
        className,
      )}
    >
      <Heart className={cn("h-5 w-5", saved && "fill-burgundy text-burgundy")} aria-hidden />
    </button>
  );
}
