import {
  Clapperboard,
  Drama,
  Film,
  Heart,
  Laugh,
  Rocket,
  Sparkles,
  Swords,
  type LucideIcon,
} from "lucide-react";

export interface GenreInfo {
  name: string;
  icon: LucideIcon;
}

/** Genres featured on the home page "Browse by Genre" section. */
export const FEATURED_GENRES: GenreInfo[] = [
  { name: "Action", icon: Swords },
  { name: "Comedy", icon: Laugh },
  { name: "Drama", icon: Drama },
  { name: "Romance", icon: Heart },
  { name: "Thriller", icon: Film },
  { name: "Animation", icon: Sparkles },
  { name: "Sci-Fi", icon: Rocket },
  { name: "Documentary", icon: Clapperboard },
];
