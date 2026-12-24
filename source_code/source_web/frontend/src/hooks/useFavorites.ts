import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/services/api";
import { userService } from "@/services/userService";
import type { Movie } from "@/types";

export function useFavorites() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = ["user", user?.id, "favorites"];

  const query = useQuery({
    queryKey: key,
    queryFn: () => userService.getFavorites(user!),
    enabled: Boolean(user),
  });

  const ids = new Set((query.data ?? []).map((m) => m.id));

  const toggle = useMutation({
    mutationFn: async (movie: Movie) => {
      if (!user) throw new Error("Please sign in to save favorites.");
      if (ids.has(movie.id)) {
        await userService.removeFavorite(user, movie.id);
        return { movie, added: false };
      }
      await userService.addFavorite(user, movie.id);
      return { movie, added: true };
    },
    onMutate: async (movie) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<Movie[]>(key);
      queryClient.setQueryData<Movie[]>(key, (old = []) =>
        old.some((m) => m.id === movie.id) ? old.filter((m) => m.id !== movie.id) : [movie, ...old],
      );
      return { previous };
    },
    onError: (error, _movie, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
      toast.error(getErrorMessage(error));
    },
    onSuccess: ({ movie, added }) => {
      toast.success(added ? `Added “${movie.title}” to Favorites` : `Removed “${movie.title}” from Favorites`);
      queryClient.invalidateQueries({ queryKey: ["user", user?.id, "history"] });
      queryClient.invalidateQueries({ queryKey: ["recommendations"] });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  return {
    favorites: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isFavorite: (id: string) => ids.has(id),
    toggleFavorite: (movie: Movie) => toggle.mutate(movie),
  };
}
