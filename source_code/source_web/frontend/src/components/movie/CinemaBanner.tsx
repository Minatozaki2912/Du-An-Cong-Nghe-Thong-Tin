import { Clapperboard } from "lucide-react";
import type { ReactNode } from "react";

import { Container } from "@/components/common/States";

export function CinemaBanner({ eyebrow, title, description, children }: {
  eyebrow: string; title: string; description: string; children?: ReactNode;
}) {
  return <section className="cinema-banner">
    <Container className="relative grid min-h-[300px] items-center gap-7 py-9 sm:py-12 lg:min-h-[360px] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative z-10 max-w-xl">
        <p className="mb-4 flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-[#a4d2c6]"><Clapperboard className="h-4 w-4" />{eyebrow}</p>
        <h1 className="max-w-lg text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-[2.8rem]">{title}</h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300">{description}</p>
        {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
        <p className="mt-7 flex items-center gap-2 text-xs text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-[#82bbaa]" />CineMatch <span className="px-1 text-white/20">/</span> Khám phá từ lịch sử của bạn</p>
      </div>
      <div className="relative hidden h-[270px] items-center justify-center sm:flex lg:h-[300px]" aria-hidden="true">
        <svg data-icon="film-reel" viewBox="0 0 260 260" className="h-60 w-60 text-[#b6d4ce] lg:h-64 lg:w-64" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="120" cy="116" r="82" fill="currentColor" fillOpacity="0.05" />
          <circle cx="120" cy="116" r="10" />
          <circle cx="120" cy="65" r="18" />
          <circle cx="168" cy="100" r="18" />
          <circle cx="150" cy="156" r="18" />
          <circle cx="90" cy="156" r="18" />
          <circle cx="72" cy="100" r="18" />
          <path d="M120 198h72c22 0 36 10 36 28v6" />
        </svg>
      </div>
    </Container>
  </section>;
}
