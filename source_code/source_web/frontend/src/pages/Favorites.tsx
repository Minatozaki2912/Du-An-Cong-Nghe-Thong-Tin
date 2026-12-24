import { Link } from "@tanstack/react-router";
import { Heart, Trash2 } from "lucide-react";

import { RequireAuth } from "@/components/common/RequireAuth";
import { Container, EmptyState, ErrorState, PageHeader } from "@/components/common/States";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/useFavorites";
import { getErrorMessage } from "@/services/api";

function FavoritesList() {
  const { favorites, isLoading, isError, error, refetch, toggleFavorite } = useFavorites();

  if (isError) return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />;
  if (isLoading) return <MovieGridSkeleton count={6} />;
  if (favorites.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Your watchlist is empty"
        description="Tap the heart on any movie to save it here for later."
        action={
          <Button asChild variant="cta">
            <Link to="/explore">Explore Movies</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted-foreground">
        {favorites.length} saved {favorites.length === 1 ? "title" : "titles"}
      </p>
      <MovieGrid
        movies={favorites}
        renderFooter={(movie) => (
          <button
            type="button"
            onClick={() => toggleFavorite(movie)}
            className="mt-1 inline-flex items-center gap-1.5 rounded-full px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-burgundy"
            aria-label={`Remove ${movie.title} from Favorites`}
          >
            <Trash2 className="h-4 w-4" aria-hidden /> Remove
          </button>
        )}
      />
    </>
  );
}

export default function Favorites() {
  return (
    <>
      <PageHeader eyebrow="Your watchlist" title="Favorites" description="Movies you've saved to watch later." />
      <RequireAuth title="Log in to see your Favorites" description="Save movies to your personal watchlist with a free account.">
        {() => (
          <Container className="py-10">
            <FavoritesList />
          </Container>
        )}
      </RequireAuth>
    </>
  );
}
