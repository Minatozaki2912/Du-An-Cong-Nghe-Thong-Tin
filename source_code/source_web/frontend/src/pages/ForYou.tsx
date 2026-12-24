import { useState } from "react";
import { RequireAuth } from "@/components/common/RequireAuth";
import { Container } from "@/components/common/States";
import { CinemaBanner } from "@/components/movie/CinemaBanner";
import { AccountExperience } from "@/components/recommendation/AccountExperience";
import { SessionExperiment } from "@/components/recommendation/SessionExperiment";
import { cn } from "@/lib/utils";
import { SESSION_DEMO_SUPPORTED } from "@/services/api";

export default function ForYou() {
  const [demoMode, setDemoMode] = useState<"notebook" | "account">("account");
  return (
    <>
      <CinemaBanner eyebrow="CineMatch · Dành cho bạn" title="Bạn sẽ xem gì tiếp theo?" description="Khám phá những bộ phim mới từ lịch sử xem của bạn. M4 tạo danh sách gợi ý; bạn chọn câu chuyện muốn xem tiếp." />
      <Container className="pt-5">
        <div role="tablist" aria-label="Chọn trường hợp demo" className="grid gap-3 sm:grid-cols-2">
          {SESSION_DEMO_SUPPORTED && <button id="notebook-demo-tab" role="tab" aria-selected={demoMode === "notebook"} aria-controls="notebook-demo-panel" onClick={() => setDemoMode("notebook")} className={cn("rounded-xl border px-4 py-3 text-left text-sm transition-colors", demoMode === "notebook" ? "border-burgundy bg-accent text-burgundy shadow-soft" : "border-border bg-card text-foreground hover:border-burgundy/30")}><span className="block font-semibold">1. Thử M4 với user KION</span><span className="mt-1 block text-xs text-muted-foreground">Chọn lịch sử, chạy model và xem Top-K.</span></button>}
          <button id="account-demo-tab" role="tab" aria-selected={demoMode === "account"} aria-controls="account-demo-panel" onClick={() => setDemoMode("account")} className={cn("rounded-xl border px-4 py-3 text-left text-sm transition-colors", demoMode === "account" ? "border-burgundy bg-accent text-burgundy shadow-soft" : "border-border bg-card text-foreground hover:border-burgundy/30")}><span className="block font-semibold">2. Gợi ý cho tài khoản của tôi</span><span className="mt-1 block text-xs text-muted-foreground">Tìm phim mới từ toàn bộ lịch sử xem.</span></button>
        </div>
      </Container>
      {demoMode === "notebook" && SESSION_DEMO_SUPPORTED ? <Container className="py-8"><div id="notebook-demo-panel" role="tabpanel" aria-labelledby="notebook-demo-tab"><SessionExperiment /></div></Container> : (
        <div id="account-demo-panel" role="tabpanel" aria-labelledby="account-demo-tab">
          <RequireAuth title="Đăng nhập để tạo lịch sử xem" description="Tạo tài khoản hoặc đăng nhập, sau đó ghi lại các phim bạn đã xem.">
            {(user) => <AccountExperience user={user} />}
          </RequireAuth>
        </div>
      )}
    </>
  );
}
