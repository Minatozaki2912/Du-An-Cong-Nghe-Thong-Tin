import type { Movie, MovieQuery, PaginatedMovies, SortOption } from "@/types";

export const DEFAULT_PAGE_SIZE = 12;

/** Filter, sort and paginate a list of movies (used by the mock movie service). */
export function queryMovies(all: Movie[], query: MovieQuery): PaginatedMovies {
  const { search, genre, contentType, sort = "popularity", page = 1, pageSize = DEFAULT_PAGE_SIZE } = query;
  const term = search?.trim().toLowerCase();

  let items = all.filter((m) => {
    if (term && !m.title.toLowerCase().includes(term)) return false;
    if (genre && !m.genres.includes(genre)) return false;
    if (contentType && m.contentType !== contentType) return false;
    return true;
  });

  items = sortMovies(items, sort);

  const total = items.length;
  const end = page * pageSize;
  return { items: items.slice(0, end), total, page, pageSize, hasMore: end < total };
}

export function sortMovies(items: Movie[], sort: SortOption): Movie[] {
  const copy = [...items];
  switch (sort) {
    case "title":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case "rating":
      // Movies without a rating go last; never treat a missing rating as 0 in the UI.
      return copy.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    case "popularity":
    default:
      return copy.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  }
}

export function formatRating(rating?: number): string | null {
  if (rating === undefined || rating === null || Number.isNaN(rating)) return null;
  return rating.toFixed(1);
}

export function movieMeta(movie: Movie): string {
  return [movie.releaseYear, movie.genres.slice(0, 2).join(" · ")].filter(Boolean).join(" • ");
}

/** A legal place to look for an official trailer when the dataset has no trailer URL. */
export function trailerSearchUrl(movie: Movie): string {
  const q = `${movie.title} ${movie.releaseYear ?? ""} official trailer`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}
