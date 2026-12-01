import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { resolveLangPath } from "@/lib/i18n";

export const Route = createFileRoute("/$")({
  head: () => ({
    meta: [
      { title: "Join&Acquire" },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: ({ location }) => {
    const resolved = resolveLangPath(location.pathname);
    if (resolved) {
      const search = { ...(location.search as Record<string, unknown>), lang: resolved.lang };
      throw redirect({ to: resolved.to, search, replace: true });
    }
    throw notFound();
  },
  component: () => null,
});