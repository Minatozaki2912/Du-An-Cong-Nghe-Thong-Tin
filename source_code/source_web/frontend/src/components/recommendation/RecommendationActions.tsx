import { Quote, ThumbsDown, ThumbsUp } from "lucide-react";

import type { RecommendedMovie } from "@/types";

export function RecommendationActions({
  item,
  onFeedback,
  disabled,
  value,
}: {
  item: RecommendedMovie;
  onFeedback: (type: "not_interested" | "more_like_this") => void;
  disabled?: boolean;
  value?: "not_interested" | "more_like_this" | undefined;
}) {
  return (
    <div className="space-y-2 pt-1">
      {item.reason && (
        <p className="flex gap-1.5 text-[0.82rem] leading-snug text-foreground/80">
          <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden />
          {item.reason}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onFeedback("more_like_this")}
          className="inline-flex min-h-8 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1.5 text-xs font-medium text-navy transition-colors hover:border-navy hover:bg-secondary aria-pressed:border-burgundy aria-pressed:bg-gold-soft disabled:opacity-50 [&_svg]:shrink-0"
          aria-label={`Hợp gu: ${item.movie.title}`}
          aria-pressed={value === "more_like_this"}
        >
          <ThumbsUp className="h-3.5 w-3.5" aria-hidden /> Hợp gu
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onFeedback("not_interested")}
          className="inline-flex min-h-8 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-border bg-card px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-burgundy hover:text-burgundy aria-pressed:border-burgundy aria-pressed:bg-gold-soft disabled:opacity-50 [&_svg]:shrink-0"
          aria-label={`Không hợp: ${item.movie.title}`}
          aria-pressed={value === "not_interested"}
          title="Không hợp"
        >
          <ThumbsDown className="h-3.5 w-3.5" aria-hidden /> Không hợp
        </button>
      </div>
    </div>
  );
}
