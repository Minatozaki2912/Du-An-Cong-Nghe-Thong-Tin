import { MOCK_FEATURED_ID, MOCK_MOVIES, MOCK_TRENDING_IDS } from "@/data/mockMovies";
import type { Movie, MovieQuery, PaginatedMovies } from "@/types";
import { queryMovies, sortMovies } from "@/utils/movies";

import { ApiError, USE_MOCK, apiRequest, mockDelay } from "./api";

/** Accepts both camelCase and snake_case movie payloads from the backend. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeMovie(raw: any): Movie {
  return {
    id: String(raw.id ?? raw.movie_id),
    hasEmbedding: raw.hasEmbedding,
    title: raw.title ?? "Untitled",
    genres: Array.isArray(raw.genres)
      ? raw.genres
      : typeof raw.genres === "string"
        ? raw.genres.split(/[|,]/).map((g: string) => g.trim()).filter(Boolean)
        : [],
    contentType: raw.contentType ?? raw.content_type ?? "Movie",
    posterUrl: raw.posterUrl ?? raw.poster_url ?? undefined,
    posterSourceUrl: raw.posterSourceUrl ?? undefined,
    backdropUrl: raw.backdropUrl ?? raw.backdrop_url ?? undefined,
    releaseYear: raw.releaseYear ?? raw.release_year ?? undefined,
    rating: raw.rating ?? undefined,
    overview: raw.overview ?? undefined,
    trailerUrl: raw.trailerUrl ?? raw.trailer_url ?? undefined,
    popularity: raw.popularity ?? undefined,
  };
}

export function findMockMovie(id: string): Movie | undefined {
  return MOCK_MOVIES.find((m) => m.id === id);
}

export const movieService = {
  async getMovies(query: MovieQuery): Promise<PaginatedMovies> {
    if (USE_MOCK) {
      await mockDelay();
      return queryMovies(MOCK_MOVIES, query);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any>("/movies", {
      query: {
        search: query.search,
        genre: query.genre,
        content_type: query.contentType,
        sort: query.sort,
        page: query.page,
        page_size: query.pageSize,
        recommendable_only: query.recommendableOnly,
      },
    });
    return { ...data, items: (data.items ?? []).map(normalizeMovie), hasMore: data.hasMore ?? data.has_more };
  },

  async getMovieById(id: string): Promise<Movie> {
    if (USE_MOCK) {
      await mockDelay(250);
      const movie = findMockMovie(id);
      if (!movie) throw new ApiError("We couldn't find this movie.", 404);
      return movie;
    }
    return normalizeMovie(await apiRequest(`/movies/${encodeURIComponent(id)}`));
  },

  async getFeatured(): Promise<Movie> {
    if (USE_MOCK) {
      await mockDelay(200);
      return findMockMovie(MOCK_FEATURED_ID)!;
    }
    return normalizeMovie(await apiRequest("/movies/featured"));
  },

  async getTrending(limit = 10): Promise<Movie[]> {
    if (USE_MOCK) {
      await mockDelay();
      return MOCK_TRENDING_IDS.slice(0, limit).map((id) => findMockMovie(id)!);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any[]>("/movies/trending", { query: { limit } });
    return data.map(normalizeMovie);
  },

  async getPopular(limit = 12): Promise<Movie[]> {
    if (USE_MOCK) {
      await mockDelay();
      return sortMovies(MOCK_MOVIES, "popularity").slice(0, limit);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any[]>("/movies/popular", { query: { limit } });
    return data.map(normalizeMovie);
  },

  async getSimilar(id: string, limit = 8): Promise<Movie[]> {
    if (USE_MOCK) {
      await mockDelay();
      const base = findMockMovie(id);
      if (!base) return [];
      return sortMovies(
        MOCK_MOVIES.filter((m) => m.id !== id && m.genres.some((g) => base.genres.includes(g))),
        "popularity",
      )
        .sort(
          (a, b) =>
            b.genres.filter((g) => base.genres.includes(g)).length -
            a.genres.filter((g) => base.genres.includes(g)).length,
        )
        .slice(0, limit);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await apiRequest<any[]>(`/movies/${encodeURIComponent(id)}/similar`, {
      query: { limit },
    });
    return data.map(normalizeMovie);
  },

  async getGenres(): Promise<string[]> {
    if (USE_MOCK) {
      return Array.from(new Set(MOCK_MOVIES.flatMap((m) => m.genres))).sort();
    }
    return apiRequest<string[]>("/movies/genres");
  },
};
