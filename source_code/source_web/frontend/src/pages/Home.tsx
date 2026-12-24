import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Container, ErrorState, SectionHeader } from "@/components/common/States";
import { MovieCarousel } from "@/components/movie/MovieCarousel";
import { CinemaBanner } from "@/components/movie/CinemaBanner";
import { MovieGrid, MovieGridSkeleton } from "@/components/movie/MovieGrid";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { FEATURED_GENRES } from "@/data/genres";
import { usePersonalization, useRecommendations, useStarterPicks } from "@/hooks/useRecommendations";
import { getErrorMessage } from "@/services/api";
import { movieService } from "@/services/movieService";

function Hero() {
  return <CinemaBanner eyebrow="CineMatch" title="Khám phá những câu chuyện mới." description="Từ những bộ phim bạn đã xem, tìm gợi ý cho lần xem tiếp theo. Khám phá kho phim hoặc bắt đầu với danh sách dành cho bạn.">
    <Button asChild variant="cta" size="lg"><Link to="/for-you">Xem gợi ý <ArrowRight className="h-4 w-4" /></Link></Button>
    <Button asChild variant="outline" size="lg" className="border-white/25 bg-white/5 text-white hover:bg-white/15"><Link to="/explore">Khám phá phim</Link></Button>
  </CinemaBanner>;
}

function RecommendedSection() {
  const { user, isReady } = useAuth();
  const personalization = usePersonalization();
  const isNew = personalization.stage === "new";
  const personalized = useRecommendations(
    "auto",
    { timeContext: "weekday", engagementLevel: "medium" },
    10,
    personalization.stage === "personalized",
  );
  const starter = useStarterPicks(10, isNew);
  const recs = isNew ? starter : personalized;
  const isLoading = Boolean(user) && (personalization.isLoading || !personalization.stage || recs.isLoading);

  const action = (
    <Button asChild variant="link" className="px-0 md:mr-24">
      <Link to="/for-you">
        See all picks <ArrowRight />
      </Link>
    </Button>
  );

  return (
    <section className="py-8">
      <Container>
        <div className="rounded-xl border border-border bg-card p-4 shadow-soft sm:p-6">
          <div className="relative">
            <SectionHeader
              eyebrow={isNew ? "Get started" : "Just for you"}
              title={isNew ? "Popular Picks to Start With" : "Recommended for You"}
              description={
                isNew
                  ? "Add movies you have watched to your history to receive personalized recommendations."
                  : "Movies selected based on your interests and viewing patterns."
              }
              action={user ? action : undefined}
            />
            {!isReady ? (
              <MovieCarousel isLoading label="Recommended for you" />
            ) : !user ? (
              <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border bg-background p-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-lg text-foreground/80">
                  Log in to get movie picks tailored to your taste — and to the moment you're watching in.
                </p>
                <div className="flex gap-3">
                  <Button asChild variant="cta">
                    <Link to="/login" search={{ redirect: "/for-you" }}>Log in</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/register">Create account</Link>
                  </Button>
                </div>
              </div>
            ) : personalization.isError || recs.isError ? (
              <ErrorState
                message={getErrorMessage(personalization.error ?? recs.error)}
                onRetry={() => (personalization.isError ? personalization.refetch() : recs.refetch())}
              />
            ) : (
              <MovieCarousel
                isLoading={isLoading}
                movies={recs.data?.items.map((i) => i.movie)}
                label="Recommended for you"
              />
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

export default function Home() {
  const trending = useQuery({ queryKey: ["movies", "trending"], queryFn: () => movieService.getTrending(10) });
  const popular = useQuery({ queryKey: ["movies", "popular"], queryFn: () => movieService.getPopular(12) });

  return (
    <>
      <Hero />

      <section className="pt-8">
        <Container>
          <SectionHeader eyebrow="This week" title="Trending Movies" />
          {trending.isError ? (
            <ErrorState message={getErrorMessage(trending.error)} onRetry={() => trending.refetch()} />
          ) : (
            <MovieCarousel movies={trending.data} isLoading={trending.isLoading} label="Trending movies" />
          )}
        </Container>
      </section>

      <RecommendedSection />

      <section className="py-4">
        <Container>
          <SectionHeader eyebrow="Find your mood" title="Browse by Genre" />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FEATURED_GENRES.map(({ name, icon: Icon }) => (
              <li key={name}>
                <Link
                  to="/explore"
                  search={{ genre: name }}
                  className="group flex items-center gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-burgundy/40"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary text-burgundy transition-colors group-hover:bg-burgundy group-hover:text-burgundy-foreground">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="font-semibold text-navy">{name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="pt-8">
        <Container>
          <SectionHeader
            eyebrow="Crowd favourites"
            title="Popular Movies"
            action={
              <Button asChild variant="link" className="px-0">
                <Link to="/explore" search={{ sort: "popularity" }}>
                  Explore all <ArrowRight />
                </Link>
              </Button>
            }
          />
          {popular.isError ? (
            <ErrorState message={getErrorMessage(popular.error)} onRetry={() => popular.refetch()} />
          ) : popular.isLoading || !popular.data ? (
            <MovieGridSkeleton count={12} />
          ) : (
            <MovieGrid movies={popular.data} />
          )}
        </Container>
      </section>
    </>
  );
}
