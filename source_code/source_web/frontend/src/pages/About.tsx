import { Link } from "@tanstack/react-router";
import { CalendarDays, Gauge, Heart, Search, Sparkles } from "lucide-react";

import { Container, PageHeader } from "@/components/common/States";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: Search, title: "Browse and search", text: "Explore the catalog by title, genre and type." },
  { icon: Heart, title: "Save what you love", text: "Your favorites and activity help us learn your taste." },
  {
    icon: CalendarDays,
    title: "Context matters",
    text: "Weekday or weekend — the moment you're watching in can change what fits best.",
  },
  {
    icon: Gauge,
    title: "Your engagement",
    text: "Low, medium or high: pick how absorbed you want to be, or let CineMatch decide automatically.",
  },
];

export default function About() {
  return (
    <>
      <PageHeader
        eyebrow="About the project"
        title="What is CineMatch?"
        description="CineMatch is an academic project that shows how context-aware recommendations can make finding a movie feel effortless."
      />
      <Container className="py-12">
        <div className="grid gap-5 sm:grid-cols-2">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-3xl border border-border bg-card p-6 shadow-soft">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold-soft text-burgundy">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 font-sans text-lg font-semibold text-navy">{s.title}</h2>
              <p className="mt-1 text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-3xl bg-navy p-8 text-navy-foreground sm:p-10">
          <h2 className="text-3xl font-semibold">Ready for your picks?</h2>
          <p className="mt-2 max-w-xl text-navy-foreground/80">
            The recommendations themselves are produced by a separate recommendation service. This website is the
            everyday viewer's window into it.
          </p>
          <Button asChild variant="gold" size="lg" className="mt-6">
            <Link to="/for-you">
              <Sparkles /> See movies picked for you
            </Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
