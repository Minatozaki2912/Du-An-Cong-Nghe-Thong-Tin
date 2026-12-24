import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ChevronLeft, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MoviePoster } from "@/components/movie/MoviePoster";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUICK_ONBOARDING_SUPPORTED, getErrorMessage } from "@/services/api";
import { movieService } from "@/services/movieService";
import { userService } from "@/services/userService";
import type { Movie, User, ViewingCompletion } from "@/types";

const COMPLETION = [
  { value: "all", label: "Xem hết", detail: "100%" },
  { value: "most", label: "Xem phần lớn", detail: "khoảng 75%" },
  { value: "half", label: "Xem một nửa", detail: "khoảng 50%" },
  { value: "little", label: "Xem một ít", detail: "khoảng 25%" },
] as const;

function dayString(offset = 0) {
  const date = new Date(); date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function HistorySetup({ user, onReady }: { user: User; onReady: () => void }) {
  if (!QUICK_ONBOARDING_SUPPORTED) return <section className="rounded-3xl bg-card p-6"><h2 className="text-2xl font-semibold">Chọn phim bạn đã xem</h2><p className="mt-2">Mở phim trong danh sách và ghi lại lượt xem, sau đó quay lại nhận gợi ý.</p><div className="mt-4 flex gap-2"><Button asChild variant="outline"><Link to="/explore">Tìm phim</Link></Button><Button onClick={onReady}>Xem gợi ý</Button></div></section>;
  return <QuickHistorySetup user={user} onReady={onReady} />;
}

function QuickHistorySetup({ user, onReady }: { user: User; onReady: () => void }) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<"choose" | "confirm">("choose");
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Movie[]>([]);
  const [completion, setCompletion] = useState<ViewingCompletion | "">("");
  const [day, setDay] = useState("");
  const [individual, setIndividual] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, { day?: string; completion?: ViewingCompletion | "" }>>({});
  const history = useQuery({ queryKey: ["user", user.id, "history"], queryFn: () => userService.getHistory(user) });
  const version = history.data?.filter((event) => event.type === "view").map((event) => `${event.id}:${event.timestamp}:${event.watchedPct}`).join("|");
  const status = useQuery({ queryKey: ["user", user.id, "onboarding", version], queryFn: () => userService.getOnboardingStatus(), enabled: history.data !== undefined });
  const movies = useQuery({
    queryKey: ["onboarding", "movies", search.trim()],
    queryFn: async () => (await movieService.getMovies({ search: search.trim().length >= 2 ? search.trim() : "", pageSize: 24, recommendableOnly: true })).items,
  });
  const watched = new Set(status.data?.already_watched_ids ?? []);
  const choices = selected.map((movie) => ({ movie_id: movie.id, watched_date: overrides[movie.id]?.day ?? day, completion: overrides[movie.id]?.completion ?? completion }));
  const confirmed = choices.length > 0 && choices.every((choice) => choice.completion !== "" && choice.watched_date !== "" && choice.watched_date <= dayString());
  const save = useMutation({
    mutationFn: () => userService.saveOnboardingViewings(choices.map((choice) => ({ ...choice, completion: choice.completion as ViewingCompletion }))),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", user.id, "history"] }),
        queryClient.invalidateQueries({ queryKey: ["user", user.id, "onboarding"] }),
        queryClient.invalidateQueries({ queryKey: ["recommendations"] }),
      ]);
      setSelected([]); setOverrides({}); setCompletion(""); setDay(""); setSearch(""); setStep("choose"); setEditing(false);
      toast.success("Đã lưu lịch sử xem", { description: "M4 đang cập nhật gợi ý từ toàn bộ lịch sử của bạn." });
      onReady();
    },
  });
  const toggle = (movie: Movie) => setSelected((items) => items.some((item) => item.id === movie.id) ? items.filter((item) => item.id !== movie.id) : items.length < 30 ? [...items, movie] : items);
  const error = history.error ?? status.error ?? movies.error ?? save.error;
  if (status.data?.view_count && !editing) return (
    <section id="quick-history-setup" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4">
      <div><h2 className="text-base font-semibold">Lịch sử xem của bạn</h2><p className="mt-1 text-sm text-muted-foreground">Đã lưu {status.data.unique_movie_count} phim. Bạn có thể xem gợi ý hoặc bổ sung phim đã xem.</p></div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setEditing(true)}>Thêm phim đã xem</Button><Button variant="cta" onClick={onReady}>Xem gợi ý của tôi</Button><Button variant="ghost" asChild><Link to="/history">Xem lịch sử</Link></Button></div>
    </section>
  );
  return (
    <section id="quick-history-setup" className="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs text-muted-foreground">Bước {step === "choose" ? "1 / 2" : "2 / 2"}</p><h2 className="mt-1 text-xl font-semibold text-navy">{step === "choose" ? "Thêm phim bạn đã xem" : "Xác nhận lịch sử xem"}</h2><p className="mt-2 max-w-3xl text-sm text-muted-foreground">{step === "choose" ? "Chọn phim đã xem, sau đó xác nhận ngày và mức xem. Chưa lưu gì cho đến khi bạn xác nhận." : "Chọn mức độ đã xem và ngày xem cho cả nhóm. Có thể sửa riêng từng phim."}</p></div>
        {!!status.data?.view_count && <Button variant="ghost" onClick={() => { setEditing(false); setSelected([]); setStep("choose"); }}>Đóng</Button>}
      </div>
      {!!status.data?.view_count && <p className="rounded-2xl bg-gold-soft/60 px-4 py-3 text-sm">Bạn đã ghi {status.data.unique_movie_count} phim vào lịch sử.{!status.data.ready_for_recommendations && " Chọn thêm phim bạn đã xem để có gợi ý theo lịch sử."}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{getErrorMessage(error)}</p>}
      {step === "choose" ? (
        <>
          <div className="space-y-1"><label htmlFor="history-movie-search" className="text-sm font-medium">Tìm phim bạn đã xem</label><Input id="history-movie-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nhập tên phim, hoặc chọn trong danh sách dưới đây" /></div>
          {selected.length > 0 && <div className="flex flex-wrap gap-2" aria-label="Phim đã chọn">{selected.map((movie) => <button key={movie.id} onClick={() => toggle(movie)} className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-2 text-xs">{movie.title}<X className="h-3 w-3" aria-label="Bỏ chọn" /></button>)}</div>}
          <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-3">
            <p className="text-sm" role="status">Đã chọn <strong>{selected.length}</strong> phim{selected.length < 3 ? " · nên chọn ít nhất 3 phim để bắt đầu" : ""}</p>
            <Button variant="cta" disabled={selected.length === 0} onClick={() => setStep("confirm")}>Tiếp tục</Button>
          </div>
          {movies.isPending || status.isPending ? <p role="status" className="py-8 text-sm text-muted-foreground">Đang tải phim…</p> : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" aria-label="Chọn phim đã xem">
              {movies.data?.map((movie) => {
                const active = selected.some((item) => item.id === movie.id), recorded = watched.has(movie.id);
                return <button key={movie.id} type="button" aria-label={`Chọn ${movie.title}`} aria-pressed={active} disabled={recorded || save.isPending} onClick={() => toggle(movie)} className={`relative rounded-2xl border-2 p-2 text-left transition ${active ? "border-burgundy bg-gold-soft/40" : "border-transparent bg-secondary/40 hover:border-border"} disabled:opacity-60`}>
                  <MoviePoster movie={movie} className="rounded-xl" /><span className="mt-2 block text-sm font-semibold">{movie.title}</span><span className="block text-xs text-muted-foreground">{movie.releaseYear}</span>
                  <span className={`absolute right-3 top-3 rounded border border-border px-2 py-1 text-xs ${active || recorded ? "bg-burgundy text-white" : "bg-card text-navy"}`}>{active || recorded ? <><Check className="mr-1 inline h-3 w-3" />{recorded ? "Đã ghi" : "Đã chọn"}</> : "Chọn phim"}</span>
                </button>;
              })}
            </div>
          )}
          {movies.data?.length === 0 && <p className="text-sm text-muted-foreground">Chưa tìm thấy phim. Thử một tên khác.</p>}

        </>
      ) : (
        <>
          <fieldset className="space-y-3"><legend className="text-sm font-semibold">Bạn đã xem các phim này đến đâu?</legend><div className="grid gap-2 sm:grid-cols-4">{COMPLETION.map((option) => <button key={option.value} type="button" aria-pressed={completion === option.value} onClick={() => setCompletion(option.value)} className={`rounded-2xl border p-4 text-left ${completion === option.value ? "border-burgundy bg-gold-soft" : "border-border"}`}><span className="block font-semibold">{option.label}</span><span className="text-xs text-muted-foreground">{option.detail}</span></button>)}</div></fieldset>
          <div className="space-y-2"><label htmlFor="onboarding-watched-day" className="text-sm font-semibold">Ngày bạn đã xem (có thể ước lượng)</label><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => setDay(dayString())}>Hôm nay</Button><Button type="button" variant="outline" onClick={() => setDay(dayString(-1))}>Hôm qua</Button><Input id="onboarding-watched-day" aria-label="Ngày đã xem cho cả nhóm" type="date" max={dayString()} value={day} onChange={(event) => setDay(event.target.value)} className="w-48" /></div><p className="text-xs text-muted-foreground">Áp dụng chung cho các phim đã chọn. Nếu xem vào những ngày khác nhau, chỉnh từng phim bên dưới.</p></div>
          <details onToggle={(event) => setIndividual(event.currentTarget.open)} className="rounded-2xl bg-secondary/50 p-4"><summary className="cursor-pointer text-sm font-medium">Chỉnh riêng từng phim ({selected.length})</summary>{individual && <div className="mt-3 space-y-3">{selected.map((movie) => <div key={movie.id} className="grid items-center gap-2 sm:grid-cols-[1fr_180px_180px]"><span className="text-sm font-medium">{movie.title}</span><select aria-label={`Mức độ xem ${movie.title}`} className="h-10 rounded-xl border bg-card px-2 text-sm" value={overrides[movie.id]?.completion ?? completion} onChange={(event) => setOverrides((current) => ({ ...current, [movie.id]: { ...current[movie.id], completion: event.target.value as ViewingCompletion | "" } }))}><option value="">Chọn mức độ xem</option>{COMPLETION.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><Input type="date" aria-label={`Ngày xem ${movie.title}`} max={dayString()} value={overrides[movie.id]?.day ?? day} onChange={(event) => setOverrides((current) => ({ ...current, [movie.id]: { ...current[movie.id], day: event.target.value } }))} /></div>)}</div>}</details>
          <p className="text-xs text-muted-foreground">Bạn đang xác nhận lịch sử tự khai báo. Mức độ xem được quy đổi gần đúng; đây không phải dữ liệu đo từ trình phát phim.</p>
          <div className="flex flex-wrap justify-between gap-3"><Button variant="outline" disabled={save.isPending} onClick={() => setStep("choose")}><ChevronLeft /> Chọn lại phim</Button><Button variant="cta" disabled={!confirmed || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Đang lưu…" : "Lưu và nhận gợi ý"}</Button></div>
        </>
      )}
      <Button asChild variant="link" size="sm"><Link to="/history">Xem lịch sử đã lưu</Link></Button>
    </section>
  );
}
