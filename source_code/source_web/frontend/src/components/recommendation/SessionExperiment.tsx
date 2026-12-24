import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckCircle2, Play, RotateCcw, SkipForward } from "lucide-react";

import { MovieGrid } from "@/components/movie/MovieGrid";
import { MoviePoster } from "@/components/movie/MoviePoster";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/services/api";
import { sessionService } from "@/services/sessionService";
import { userService } from "@/services/userService";
import type { User } from "@/types";
import type { SessionRequest } from "@/types/session";

export function SessionExperiment({ accountUser }: { accountUser?: User }) {
  const model = "M4";
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [topK, setTopK] = useState<5 | 10 | 20>(10);
  const [prefix, setPrefix] = useState<number | undefined>();
  const config = useQuery({ queryKey: ["dacntt", "config"], queryFn: sessionService.config, staleTime: Infinity });
  const users = useQuery({ queryKey: ["dacntt", "users", search], queryFn: () => sessionService.users(search), enabled: !accountUser, staleTime: 60_000 });
  const history = useQuery({ queryKey: ["user", accountUser?.id, "history"], queryFn: () => userService.getHistory(accountUser!), enabled: !!accountUser });
  const trial = useMutation({ mutationFn: ({ steps, finish, version }: { steps: number; finish: boolean; version?: string }) => {
    const request: SessionRequest = { model, top_k: topK, steps, finish, ...(prefix === undefined ? {} : { prefix_count: prefix }), ...(version ? { history_version: version } : {}) };
    return accountUser ? sessionService.account(accountUser.profileId, request) : sessionService.kion(userId, request);
  } });
  const data = trial.data;
  const reset = trial.reset;
  const historyVersion = history.data?.filter((e) => e.type === "view").map((e) => `${e.id}:${e.timestamp}:${e.watchedPct}`).join("|");
  useEffect(() => { if (!userId && users.data?.items[0]) setUserId(users.data.items[0].id); }, [userId, users.data]);
  useEffect(() => { reset(); setPrefix(undefined); }, [accountUser?.id, historyVersion, reset]);
  const canRun = !!config.data && (accountUser ? history.isSuccess : !!userId) && !trial.isPending;
  const run = (finish = false, steps = 0, version?: string) => trial.mutate({ finish, steps, ...(version ? { version } : {}) });
  const error = config.error ?? users.error ?? history.error ?? trial.error;
  return <div id={accountUser ? "account-session" : "kion-session"} className="space-y-6">
    <section className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-card sm:p-7">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-burgundy">M4 · Chạy thực nghiệm</p><h2 className="mt-2 text-2xl font-semibold text-navy">{accountUser ? "Chạy một phiên từ lịch sử của bạn" : "Chạy M4 với lịch sử KION"}</h2>
        <p className="mt-3 max-w-4xl text-sm text-muted-foreground">{accountUser ? "Một phần đầu lịch sử làm đầu vào. Các phim còn lại được giữ riêng để kiểm tra: model chọn phim trước, rồi mới đọc tỷ lệ xem bạn đã khai báo. Phiên này không ghi thêm lượt xem và không huấn luyện lại model." : "Chọn user và số phim Top-K. M4 dùng lịch sử đầu vào để xếp hạng, nhận phản hồi sau từng lựa chọn và cập nhật trạng thái. Các chỉ số bên dưới được tính từ chính phiên vừa chạy."}</p></div>
      <ol className="grid gap-3 text-sm sm:grid-cols-3"><li className="rounded-2xl bg-secondary/60 p-4"><strong>1. Nhận lịch sử đầu phiên</strong><p className="mt-1 text-muted-foreground">Dùng những phim đã quan sát trước phần kiểm tra.</p></li><li className="rounded-2xl bg-secondary/60 p-4"><strong>2. Gợi ý và nhận phản hồi</strong><p className="mt-1 text-muted-foreground">Chọn từng phim trong phiên, rồi cập nhật trạng thái.</p></li><li className="rounded-2xl bg-secondary/60 p-4"><strong>3. Xem Top-K và chỉ số</strong><p className="mt-1 text-muted-foreground">Chấm đúng danh sách đã xếp hạng khi phiên hoàn tất.</p></li></ol>
      <div className={`grid gap-4 ${accountUser ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
        {!accountUser && <div className="space-y-1"><label htmlFor="session-user-search" className="text-sm font-medium">Tìm mã user KION</label><Input id="session-user-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ví dụ: 459" /></div>}
        {!accountUser && <div className="space-y-1"><label htmlFor="session-user" className="text-sm font-medium">User thuộc tập test</label><select id="session-user" className="h-11 w-full rounded-xl border bg-card px-3 text-sm" value={userId} disabled={trial.isPending} onChange={(event) => { setUserId(event.target.value); reset(); }}>
          {userId && !users.data?.items.some((u) => u.id === userId) && <option value={userId}>User {userId}</option>}
          {!userId && <option value="">Đang tải…</option>}{users.data?.items.map((u) => <option key={u.id} value={u.id}>User {u.id} · {u.candidate_count} phim trong phiên</option>)}
        </select>{users.data?.items.length === 0 && <p className="text-xs text-muted-foreground">Không có user test khớp mã này.</p>}</div>}
        <div className="space-y-1"><p className="text-sm font-medium">Mô hình đang sử dụng</p><p className="rounded-xl border bg-secondary/40 px-3 py-3 text-sm">M4 · Joint CSAW + Cross-Entropy</p></div>
        <div className="space-y-1"><label htmlFor={accountUser ? "account-session-k" : "session-k"} className="text-sm font-medium">Số phim hiển thị (K)</label><select id={accountUser ? "account-session-k" : "session-k"} className="h-11 w-full rounded-xl border bg-card px-3 text-sm" value={topK} onChange={(event) => setTopK(Number(event.target.value) as 5 | 10 | 20)}>{[5, 10, 20].map((k) => <option key={k} value={k}>Top {k}</option>)}</select></div>
        {accountUser && data?.prefix_choices && <div className="space-y-1"><label htmlFor="session-prefix" className="text-sm font-medium">Số lượt đầu làm lịch sử</label><select id="session-prefix" className="h-11 w-full rounded-xl border bg-card px-3 text-sm" value={prefix ?? data.prefix_count} disabled={trial.isPending} onChange={(event) => { setPrefix(Number(event.target.value)); reset(); }}>{data.prefix_choices.map((n) => <option key={n} value={n}>{n} lượt đầu</option>)}</select></div>}
      </div>
      {accountUser && <p className="rounded-2xl bg-gold-soft/60 p-4 text-sm">Đây là mô phỏng từ lịch sử tự khai báo của riêng bạn. Để phiên có ý nghĩa hơn, nên nhập khoảng 10–20 phim với ngày và mức xem thực tế, kể cả phim bạn bỏ dở.</p>}
      {error && <p role="alert" className="rounded-xl bg-destructive/5 p-3 text-sm text-destructive">{getErrorMessage(error)}</p>}
      <div className="flex flex-wrap gap-3"><Button variant="outline" disabled={!canRun} onClick={() => run(false)}><Play className="h-4 w-4" /> Bắt đầu từng lượt</Button><Button variant="cta" disabled={!canRun} onClick={() => run(true)}>{trial.isPending ? "Đang tính…" : "Xem kết quả cả phiên"}</Button>{data && <Button variant="ghost" disabled={trial.isPending} onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Đặt lại</Button>}</div>
    </section>
    {data && <>
      <section className="space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-7" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-semibold text-navy">{data.finished ? "Phiên đã hoàn tất" : "Đang mô phỏng phiên"}</h3><span className="rounded-full bg-card px-3 py-1 text-sm">Đã xếp hạng {data.completed_steps} / {data.candidate_count} phim</span></div>
        <p className="text-sm">Đầu vào: {data.prefix_count} lượt đã quan sát, {data.initial_state_count} phim tạo state ban đầu. Sau phản hồi: state có {data.state_count} phim.</p>
        {!!data.unknown_candidates_excluded && <p className="text-sm text-muted-foreground">Đã loại {data.unknown_candidates_excluded} phim kiểm tra chưa có embedding.</p>}
        {data.next_pick && <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-4"><MoviePoster movie={data.next_pick.movie} className="w-20 shrink-0 rounded-xl" /><div className="min-w-48 flex-1"><p className="text-xs font-semibold uppercase text-burgundy">Model chọn tiếp theo</p><p className="mt-1 text-lg font-semibold">{data.next_pick.movie.title}</p><p className="mt-1 text-sm text-muted-foreground">Chưa đưa phản hồi của phim này vào state.</p></div><Button variant="cta" disabled={trial.isPending} onClick={() => run(false, data.completed_steps+1, data.history_version)}><SkipForward className="h-4 w-4" /> Nhận phản hồi · sang lượt sau</Button></div>}
        {!data.finished && <Button variant="outline" disabled={trial.isPending} onClick={() => run(true, 0, data.history_version)}>Chạy hết phần còn lại</Button>}
        {data.finished && data.verification.available && <p className={data.verification.matches ? "flex items-center gap-2 text-sm font-medium" : "text-sm text-amber-800"}>{data.verification.matches && <CheckCircle2 className="h-4 w-4" />}{data.verification.matches ? "Thứ tự phim khớp kết quả notebook đã lưu." : "Thứ tự có sai khác với kết quả đã lưu; xem số liệu tính lại của phiên này."}</p>}
        <details className="text-sm"><summary className="cursor-pointer font-medium">Xem lịch sử đầu phiên và quy tắc cập nhật</summary><p className="mt-2 text-muted-foreground">State ban đầu dùng phim đã xem trên 40% và có embedding. Với reward Rc của báo cáo, phản hồi 1–5 đều lớn hơn 0, nên mỗi phim được chọn đều được thêm vào state. Ngữ cảnh lấy từ phần tử cuối state; không đọc trước phản hồi còn lại.</p><ol className="mt-3 max-h-64 space-y-2 overflow-auto">{data.input_history.map((e, i) => <li key={`${e.movie.id}-${i}`}>{e.timestamp.slice(0, 10)} · {e.movie.title} · {e.watched_pct}% · {e.included_in_state ? "có trong state đầu" : "chỉ dùng thống kê lượt xem"}</li>)}</ol></details>
      </section>
      {data.finished && data.metrics && <section className="space-y-3" aria-labelledby="session-metrics-heading"><h3 id="session-metrics-heading" className="text-2xl font-semibold text-navy">Kết quả của phiên này · K = {topK}</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[
        ["Precision", "Tỷ lệ phim phù hợp trong K vị trí đầu."], ["Recall", "Tỷ lệ phim phù hợp của cả phiên được tìm thấy trong top-K."], ["MAP", "Đánh giá các vị trí phim phù hợp; chia cho tổng phim phù hợp trong phiên."], ["NDCG", "Điểm cao hơn khi phim phù hợp đứng gần đầu danh sách."],
      ].map(([metric, help]) => <div key={metric} className="rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{metric}@{topK}</p><p className="mt-2 text-2xl font-semibold text-navy">{metric === "Precision" || metric === "Recall" ? `${((data.metrics![`${metric}@${topK}`] ?? 0)*100).toFixed(2)}%` : (data.metrics![`${metric}@${topK}`] ?? 0).toFixed(4)}</p><p className="mt-2 text-xs text-muted-foreground">{help}</p></div>)}</div><p className="text-sm text-muted-foreground">Phiên có {data.relevant_count} phim phù hợp (đã xem trên 60%) trong {data.candidate_count} ứng viên. Đây là kết quả của một phiên, không phải độ chính xác chung.{data.candidate_count < topK && ` Phiên ngắn hơn ${topK} phim; Precision vẫn chia cho ${topK} như notebook.`}</p></section>}
      {!!data.ranked.length && <section><h3 className="mb-4 text-2xl font-semibold text-navy">{data.finished ? `Top ${topK} sau khi xếp hạng theo phiên` : "Các phim đã được chọn và mở phản hồi"}</h3><MovieGrid showFavorites={false} movies={data.ranked.slice(0, topK).map((r) => r.movie)} renderFooter={(movie) => { const row = data.ranked.find((r) => r.movie.id === movie.id)!; return <div className="space-y-1 text-sm"><p className="font-semibold">Hạng {row.rank} · đã xem {row.watched_pct}%</p><p className={row.relevant ? "text-burgundy" : "text-muted-foreground"}>{row.relevant ? "Relevant theo ngưỡng báo cáo" : "Không đạt ngưỡng relevant"}</p><p className="text-xs text-muted-foreground">Reward Rc = {row.reward} · state sau lượt này: {row.state_count_after} phim</p></div>; }} /></section>}
    </>}
  </div>;
}
