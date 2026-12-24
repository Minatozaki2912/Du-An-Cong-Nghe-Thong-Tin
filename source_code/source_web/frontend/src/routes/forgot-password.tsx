import { createFileRoute } from "@tanstack/react-router";

import ForgotPassword from "@/pages/ForgotPassword";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — CineMatch" },
      { name: "description", content: "Request a link to reset your CineMatch password." },
      { property: "og:title", content: "Reset password — CineMatch" },
      { property: "og:description", content: "Request a link to reset your CineMatch password." },
    ],
  }),
  component: ForgotPassword,
});
