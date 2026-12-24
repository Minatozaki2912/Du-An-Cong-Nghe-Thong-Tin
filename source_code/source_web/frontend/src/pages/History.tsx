import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Eye, Heart, History as HistoryIcon, MessageSquare, MousePointerClick, Star, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { RequireAuth } from "@/components/common/RequireAuth";
import { Container, EmptyState, ErrorState, PageHeader } from "@/components/common/States";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getErrorMessage } from "@/services/api";
import { userService } from "@/services/userService";
import type { InteractionType, User } from "@/types";
import { formatDateTime } from "@/utils/format";
import { interactionLabel } from "@/utils/history";

const ICONS: Record<InteractionType, LucideIcon> = {
  view: Eye,
  click: MousePointerClick,
  favorite: Heart,
  rating: Star,
  feedback: MessageSquare,
};

const TONE: Record<InteractionType, string> = {
  view: "bg-navy text-navy-foreground",
  click: "bg-secondary text-navy",
  favorite: "bg-burgundy text-burgundy-foreground",
  rating: "bg-gold text-gold-foreground",
  feedback: "bg-secondary text-navy",
};

type Filter = "all" | InteractionType;

function Timeline({ user }: { user: User }) {
  const [filter, setFilter] = useState<Filter>("all");
  const history = useQuery({ queryKey: ["user", user.id, "history"], queryFn: () => userService.getHistory(user) });

  if (history.isError) return <ErrorState message={getErrorMessage(history.error)} onRetry={() => history.refetch()} />;
  if (history.isLoading || !history.data) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );
  }
  if (history.data.length === 0) {
    return (
      <EmptyState
        icon={HistoryIcon}
        title="No activity yet"
        description="Movies you open or save will appear here."
        action={
          <Button asChild variant="cta">
            <Link to="/explore">Explore Movies</Link>
          </Button>
        }
      />
    );
  }

  const types = Array.from(new Set(history.data.map((e) => e.type)));
  const items = filter === "all" ? history.data : history.data.filter((e) => e.type === filter);

  return (
    <>
      <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter by activity type">
        {(["all", ...types] as Filter[]).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={filter === t}
            onClick={() => setFilter(t)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              filter === t ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card hover:border-navy/40",
            )}
          >
            {t === "all" ? "All activity" : interactionLabel(t)}
          </button>
        ))}
      </div>

      <ol className="relative space-y-4 border-l-2 border-border pl-6 sm:pl-8">
        {items.map((event) => {
          const Icon = ICONS[event.type];
          return (
            <li key={event.id} className="relative">
              <span
                className={cn(
                  "absolute -left-[2.1rem] top-6 grid h-8 w-8 place-items-center rounded-full ring-4 ring-background sm:-left-[2.6rem]",
                  TONE[event.type],
                )}
                aria-hidden
              >
                <Icon className="h-4 w-4" />
              </span>
              <Link
                to="/movie/$id"
                params={{ id: event.movie.id }}
                className="flex items-center gap-4 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-secondary"
              >
                <div className="w-14 shrink-0 overflow-hidden rounded-lg">
                  <MoviePoster movie={event.movie} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-burgundy">
                    {interactionLabel(event.type)}
                  </p>
                  <p className="truncate font-semibold text-navy">{event.movie.title}</p>
                  <p className="text-sm text-muted-foreground">
                    <time dateTime={event.watchedDate ?? event.timestamp}>{event.watchedDate ? event.watchedDate.split("-").reverse().join("/") : formatDateTime(event.timestamp)}</time>
                    {event.type === "view" && event.watchedPct !== undefined && (
                      <span> · {event.watchedPct}% watched</span>
                    )}
                    {event.source === "onboarding" && <span> · tự khai báo, mức xem ước lượng</span>}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}

export default function History() {
  return (
    <>
      <PageHeader
        eyebrow="Your activity"
        title="History"
        description="Titles you've opened, saved or interacted with. We only mark something as watched when a viewing was recorded."
      />
      <RequireAuth title="Log in to see your history" description="Your activity history is private to your account.">
        {(user) => (
          <Container className="max-w-3xl py-10">
            <Timeline user={user} />
          </Container>
        )}
      </RequireAuth>
    </>
  );
}
