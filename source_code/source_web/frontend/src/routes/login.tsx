import { createFileRoute } from "@tanstack/react-router";

import Login from "@/pages/Login";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Log in — CineMatch" },
      { name: "description", content: "Log in to see your personal movie picks, favorites and history." },
      { property: "og:title", content: "Log in — CineMatch" },
      { property: "og:description", content: "Log in to CineMatch." },
    ],
  }),
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect } = Route.useSearch();
  return <Login redirect={redirect} />;
}
