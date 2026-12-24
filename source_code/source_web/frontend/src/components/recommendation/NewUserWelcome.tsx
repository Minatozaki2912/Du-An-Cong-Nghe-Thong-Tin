import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Compass, Heart, MousePointerClick, Sparkles, Tags } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { GENRE_PREFERENCES_SUPPORTED, VIEWING_HISTORY_SUPPORTED, getErrorMessage } from "@/services/api";
import { movieService } from "@/services/movieService";
import { userService } from "@/services/userService";
import type { User } from "@/types";
import { MIN_INTERACTIONS_FOR_PERSONALIZATION } from "@/utils/personalization";

function GenreOnboardingDialog({
  user,
  open,
  onOpenChange,
  initial,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: string[];
}) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>(initial);
  const genres = useQuery({ queryKey: ["movies", "genres"], queryFn: () => movieService.getGenres(), enabled: open });

  useEffect(() => {
    if (open) setSelected(initial);
  }, [open, initial]);

  const save = useMutation({
    mutationFn: (list: string[]) => userService.saveGenrePreferences(user, list),
    onSuccess: (_d, list) => {
      queryClient.setQueryData(["user", user.id, "preferences"], list);
      toast.success(list.length ? "Favorite genres saved" : "Genre preferences cleared");
      onOpenChange(false);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const toggle = (g: string) =>
    setSelected((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl text-navy">Which genres do you enjoy?</DialogTitle>
          <DialogDescription>
            Optional — pick a few and we'll start you off with popular titles in those genres.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2 py-2" role="group" aria-label="Favorite genres">
          {genres.isLoading && <p className="text-sm text-muted-foreground">Loading genres…</p>}
          {genres.isError && <p className="text-sm text-destructive">We couldn't load genres right now.</p>}
          {genres.data?.map((g) => {
            const active = selected.includes(g);
            return (
              <button
                key={g}
                type="button"
                aria-pressed={active}
                onClick={() => toggle(g)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                  active
                    ? "border-burgundy bg-burgundy text-burgundy-foreground"
                    : "border-border bg-card text-foreground hover:border-burgundy/50",
                )}
              >
                {active && <Check className="h-3.5 w-3.5" aria-hidden />}
                {g}
              </button>
            );
          })}
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Skip for now
          </Button>
          <Button variant="cta" onClick={() => save.mutate(selected)} disabled={save.isPending}>
            Save genres
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NewUserWelcome({
  user,
  interactionCount,
  remaining,
  genrePreferences,
}: {
  user: User;
  interactionCount: number;
  remaining: number;
  genrePreferences: string[];
}) {
  const [open, setOpen] = useState(false);
  const firstName = user.name.split(" ")[0];
  const progress = Math.min(100, (interactionCount / MIN_INTERACTIONS_FOR_PERSONALIZATION) * 100);
  const hasActivity = interactionCount > 0;

  return (
    <section
      aria-labelledby="welcome-heading"
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8"
    >
      <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gold-soft" aria-hidden />
      <div className="relative grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-burgundy">
            <Sparkles className="h-4 w-4" aria-hidden /> {hasActivity ? "Getting to know you" : "Welcome"}
          </p>
          <h2 id="welcome-heading" className="text-3xl font-semibold text-navy">
            {hasActivity ? `Nice start, ${firstName}!` : `Welcome to CineMatch, ${firstName}!`}
          </h2>
          <p className="mt-3 max-w-xl text-foreground/80">
            {VIEWING_HISTORY_SUPPORTED
              ? "Start with popular movies below. Open a title you have watched and use Log a viewing to record when and how much you watched. Favorites stay in your watchlist."
              : "We don't know your taste yet, so below are popular movies to get you started. Open titles that catch your eye and save the ones you love."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="cta">
              <Link to="/explore">
                <Compass /> Explore movies
              </Link>
            </Button>
            {GENRE_PREFERENCES_SUPPORTED && (
              <Button variant="outline" onClick={() => setOpen(true)}>
                <Tags /> {genrePreferences.length ? "Edit favorite genres" : "Choose favorite genres"}
              </Button>
            )}
          </div>
          {GENRE_PREFERENCES_SUPPORTED && genrePreferences.length > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">
              Starting you off with: <span className="font-semibold text-foreground">{genrePreferences.join(", ")}</span>
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-secondary/70 p-5">
          <p className="text-sm font-semibold text-navy">Unlock personalized picks</p>
          <Progress
            value={progress}
            className="mt-3 h-2.5"
            aria-label={`${interactionCount} of ${MIN_INTERACTIONS_FOR_PERSONALIZATION} ${VIEWING_HISTORY_SUPPORTED ? "viewings" : "activities"} recorded`}
          />
          <p className="mt-2 text-sm text-foreground/80" aria-live="polite">
            {interactionCount} of {MIN_INTERACTIONS_FOR_PERSONALIZATION} {VIEWING_HISTORY_SUPPORTED ? "viewings" : "activities"} ·{" "}
            {remaining === 1 ? "1 more to go" : `${remaining} more to go`}
          </p>
          <ul className="mt-4 space-y-2 text-sm text-foreground/80">
            <li className="flex items-center gap-2">
              <MousePointerClick className="h-4 w-4 text-burgundy" aria-hidden /> {VIEWING_HISTORY_SUPPORTED ? "Open a title you have watched" : "Open a movie's details"}
            </li>
            <li className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-burgundy" aria-hidden /> {VIEWING_HISTORY_SUPPORTED ? "Log its viewing time and percentage watched" : "Save a movie to Favorites"}
            </li>
          </ul>
        </div>
      </div>

      {GENRE_PREFERENCES_SUPPORTED && (
        <GenreOnboardingDialog user={user} open={open} onOpenChange={setOpen} initial={genrePreferences} />
      )}
    </section>
  );
}
