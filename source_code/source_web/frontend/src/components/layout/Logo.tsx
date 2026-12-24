import { Link } from "@tanstack/react-router";
import { Clapperboard } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link
      to="/"
      className={cn("inline-flex items-center gap-2 rounded-md", className)}
      aria-label="CineMatch home"
    >
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-burgundy text-white">
        <Clapperboard className="h-5 w-5" aria-hidden />
      </span>
      <span
        className={cn(
          "font-sans text-lg font-semibold tracking-tight",
          tone === "dark" ? "text-navy" : "text-navy-foreground",
        )}
      >
        Cine<span className={tone === "dark" ? "text-burgundy" : "text-white"}>Match</span>
      </span>
    </Link>
  );
}
