import { Link, useLocation } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import type { User } from "@/types";

import { Container, EmptyState } from "./States";

/** Authentication guard with a sign-in prompt for guests. */
export function RequireAuth({
  children,
  title = "Please log in to continue",
  description = "This page is personal to you. Log in or create a free account to see it.",
}: {
  children: (user: User) => ReactNode;
  title?: string;
  description?: string;
}) {
  const { user, isReady } = useAuth();
  const location = useLocation();

  if (!isReady) {
    return (
      <Container className="py-24">
        <div className="mx-auto h-64 max-w-md animate-pulse rounded-3xl bg-secondary" aria-busy="true" />
      </Container>
    );
  }

  if (!user) {
    return (
      <Container className="py-20">
        <EmptyState
          icon={Lock}
          title={title}
          description={description}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="cta">
                <Link to="/login" search={{ redirect: location.pathname }}>Log in</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/register">Create account</Link>
              </Button>
            </div>
          }
        />
      </Container>
    );
  }

  return <>{children(user)}</>;
}
