import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Eye, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { VIEWING_HISTORY_SUPPORTED, getErrorMessage } from "@/services/api";
import { userService } from "@/services/userService";
import type { Movie } from "@/types";

function localNow() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function LogViewingButton({ movie, compact = false }: { movie: Movie; compact?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");
  const [percentage, setPercentage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (viewing: { watchedAt: string; watchedPct: number }) => {
      if (!user) throw new Error("Please log in to record a viewing.");
      await userService.recordViewing(user, movie.id, viewing);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", user?.id, "history"] }),
        queryClient.invalidateQueries({ queryKey: ["recommendations"] }),
      ]);
      setOpen(false);
      setWhen("");
      setPercentage("");
      toast.success("Viewing saved", { description: "Your viewing history is ready for your next picks." });
    },
    onError: (cause) => setError(getErrorMessage(cause)),
  });

  if (!VIEWING_HISTORY_SUPPORTED) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const date = new Date(when);
    const pct = Number(percentage);
    if (!when || !Number.isFinite(date.getTime()) || date.getTime() > Date.now()) {
      setError("Choose when you watched this title, up to the current time.");
      return;
    }
    if (percentage.trim() === "" || !Number.isFinite(pct) || pct < 0 || pct > 100) {
      setError("Enter how much you watched, from 0 to 100 percent.");
      return;
    }
    // datetime-local is the viewer's local time; serialize an explicit UTC instant.
    save.mutate({ watchedAt: date.toISOString(), watchedPct: pct });
  };

  return (
    <>
      <Button variant={compact ? "outline" : "glass"} size={compact ? "sm" : "lg"} onClick={() => {
        if (!user) {
          navigate({ to: "/login", search: { redirect: window.location.pathname } });
          return;
        }
        setError(null);
        setOpen(true);
      }}>
        <Eye /> Log a viewing
      </Button>
      <Dialog open={open} onOpenChange={(next) => { if (!save.isPending) setOpen(next); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Log a viewing</DialogTitle>
            <DialogDescription>
              Record when you watched {movie.title} and how much you watched. This is a manual viewing entry.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="viewing-time">When did you watch it?</Label>
              <Input id="viewing-time" type="datetime-local" required max={localNow()} value={when}
                onChange={(event) => setWhen(event.target.value)} disabled={save.isPending} />
              <p className="text-sm text-muted-foreground">
                Your local time ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="viewing-percent">Percentage watched</Label>
              <Input id="viewing-percent" type="number" inputMode="decimal" min="0" max="100" step="any"
                required placeholder="For example, 80" value={percentage}
                onChange={(event) => setPercentage(event.target.value)} disabled={save.isPending} />
              <p className="text-sm text-muted-foreground">100% means you watched the whole title.</p>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="cta" disabled={save.isPending || !when || percentage === ""}>
                {save.isPending && <Loader2 className="animate-spin" />} Save viewing
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
