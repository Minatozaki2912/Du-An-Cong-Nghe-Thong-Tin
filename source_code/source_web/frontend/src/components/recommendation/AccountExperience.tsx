import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Compass } from "lucide-react";
import { toast } from "sonner";

import { Container, EmptyState, ErrorState } from "@/components/common/States";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { Button } from "@/components/ui/button";
import { usePersonalization, useRecommendations } from "@/hooks/useRecommendations";
import { SESSION_DEMO_SUPPORTED, QUICK_ONBOARDING_SUPPORTED, getErrorMessage } from "@/services/api";
import { recommendationService } from "@/services/recommendationService";
import { userService } from "@/services/userService";
import type { FeedbackType, RecommendationResponse, User } from "@/types";

import { HistorySetup } from "./QuickHistorySetup";
import { RecommendationActions } from "./RecommendationActions";
import { SessionExperiment } from "./SessionExperiment";

export function AccountExperience({ user }: { user: User }) {
  const [testOpen, setTestOpen] = useState(false);
  const showPicks = () => document.getElementById("account-picks")?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      <Container className="pt-8"><HistorySetup user={user} onReady={showPicks} /></Container>
      <Container className="py-8"><div id="account-picks" className="scroll-mt-24"><AccountPicks user={user} /></div></Container>
      {SESSION_DEMO_SUPPORTED && <Container className="pb-10"><details id="account-retrospective" className="rounded-3xl border bg-card p-5" onToggle={(event) => setTestOpen(event.currentTarget.open)}><summary className="cursor-pointer font-semibold">Kiểm thử hồi cứu từ lịch sử · tùy chọn</summary><p className="mt-3 text-sm text-muted-foreground">Phần này giữ lại một đoạn lịch sử để kiểm tra khả năng xếp hạng. Đây là phép thử riêng; danh sách gợi ý phim mới ở trên luôn dùng toàn bộ lịch sử đã khai báo.</p>{testOpen && <div className="mt-5"><SessionExperiment key={user.id} accountUser={user} /></div>}</details></Container>}
    </>
  );
}

function AccountPicks({ user }: { user: User }) {
  const client = useQueryClient();
  const [topK, setTopK] = useState(10);
  const p = usePersonalization();
  const recs = useRecommendations("auto", { timeContext: "weekday", engagementLevel: "medium" }, topK, !!p.stage, p.historyVersion);
  const feedbackSummary = useQuery({
    queryKey: ["user", user.id, "recommendation-feedback"], queryFn: () => userService.getRecommendationFeedback(), enabled: QUICK_ONBOARDING_SUPPORTED,
  });
  const feedback = useMutation({
    mutationFn: ({ movieId, value }: { movieId: string; value: FeedbackType }) => recommendationService.sendFeedback({ profile_id: user.profileId, movie_id: movieId, feedback: value }),
    onMutate: ({ movieId, value }) => {
      if (value === "not_interested") client.setQueriesData<RecommendationResponse>({ queryKey: ["recommendations"] }, (old) => old ? { ...old, items: old.items.filter((item) => item.movie.id !== movieId) } : old);
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["user", user.id, "history"] }),
        client.invalidateQueries({ queryKey: ["user", user.id, "recommendation-feedback"] }),
      ]);
      // Feedback preserves the current list; rejected films are removed optimistically.
      toast.success("Đã ghi nhận phản hồi của bạn");
    },
    onError: (error) => { client.invalidateQueries({ queryKey: ["recommendations"] }); toast.error(getErrorMessage(error)); },
  });
  if (p.isError || recs.isError) return <ErrorState message={getErrorMessage(p.error ?? recs.error)} onRetry={() => { p.refetch(); recs.refetch(); }} />;
  if (!p.stage || recs.isPending || !recs.data) return <MovieGridSkeleton count={12} />;
  const starter = recs.data.strategy === "starter";
  const stats = feedbackSummary.data;
  const source = recs.data.profile_source;
  return (
    <section className="space-y-6" aria-labelledby="account-picks-heading">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="account-picks-heading" className="text-2xl font-semibold text-navy">{starter ? "Một vài phim để bạn khám phá" : "Gợi ý phim dành cho bạn"}</h2><p className="mt-2 text-sm text-muted-foreground">{starter ? "Bạn chưa có đủ lịch sử phù hợp. Đây là các phim phổ biến để bắt đầu; hãy chọn thêm phim đã xem ở trên." : "M4 dùng lịch sử bạn đã xác nhận để tìm phim chưa xem. Đánh dấu phim hợp gu để chia sẻ cảm nhận của bạn."}</p></div><div className="flex flex-wrap items-end gap-3"><div className="space-y-1"><label htmlFor="account-top-k" className="block text-xs font-medium">Số phim gợi ý</label><select id="account-top-k" className="h-10 rounded-xl border bg-card px-3 text-sm" value={topK} onChange={(event) => setTopK(Number(event.target.value))}>{[5, 10, 20].map((k) => <option key={k} value={k}>Top {k}</option>)}</select></div><Button variant="outline" onClick={() => recs.refetch()} disabled={recs.isFetching}>{recs.isFetching ? "Đang cập nhật…" : "Cập nhật gợi ý"}</Button></div></div>
      {!starter && <div id="account-profile-summary" className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm shadow-soft"><p className="font-medium">Đã đọc toàn bộ {source?.view_count ?? p.interactionCount} phim trong lịch sử · {source?.positive_history_count ?? 0} phim tạo vector sở thích · {recs.data.candidate_count?.toLocaleString("vi-VN")} ứng viên chưa xem.</p><details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Thông tin M4 và cách chọn phim</summary><p className="mt-2">M4 tạo embedding từ các phim có sẵn trong model được xem trên 40%; không cần ID KION hay huấn luyện lại tài khoản. Các lượt xem ít vẫn dùng để tính ngữ cảnh.{!!source?.unknown_history_count && ` Có ${source.unknown_history_count} phim chưa có embedding, chỉ dùng để tính thống kê ngữ cảnh.`}</p><p className="mt-2">Danh sách này không giữ lại phim trong lịch sử để làm đề kiểm tra. Chưa có phản hồi thực tế cho các phim mới nên không hiển thị Recall/NDCG.</p></details></div>}
      {QUICK_ONBOARDING_SUPPORTED && (
        <div className="rounded-2xl bg-gold-soft/60 px-4 py-3 text-sm" role="status">
          {stats?.rated_count ? <><p className="font-medium">Bạn đã phản hồi {stats.rated_count} phim: {stats.liked_count} hợp gu · {stats.disliked_count} không hợp.</p><p className="mt-1 text-xs text-muted-foreground">Chỉ tính các phim bạn đã phản hồi. Đây là cảm nhận cá nhân, không phải phần trăm chính xác của mô hình.</p></> : <p>Các gợi ý có hợp với bạn không? Bấm <strong>Hợp gu</strong> hoặc <strong>Không hợp</strong> dưới từng phim.</p>}
          {feedbackSummary.isError && <p className="mt-1 text-destructive">Chưa tải được phản hồi. <button className="underline" onClick={() => feedbackSummary.refetch()}>Thử lại</button></p>}
        </div>
      )}
      {recs.data.items.length ? <MovieGrid showRanks={!starter} movies={recs.data.items.map((item) => item.movie)} renderFooter={(movie) => {
        return <RecommendationActions item={{ movie }} value={stats?.ratings[movie.id]} disabled={feedback.isPending} onFeedback={(value) => feedback.mutate({ movieId: movie.id, value })} />;
      }} /> : <EmptyState icon={Compass} title="Chưa có phim để gợi ý" description="Bạn có thể thêm lịch sử xem hoặc quay lại sau." />}
    </section>
  );
}
