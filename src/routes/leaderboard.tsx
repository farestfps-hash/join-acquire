import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ArrowRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { translate } from "@/lib/i18n";
import { useLanguage } from "@/lib/language";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: `${translate("en", "leaderboard.unavailableTitle")} — Join&Acquire` },
      { name: "description", content: translate("en", "leaderboard.unavailableDescription") },
      { property: "og:title", content: `${translate("en", "leaderboard.unavailableTitle")} — Join&Acquire` },
      { property: "og:description", content: translate("en", "leaderboard.unavailableDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LeaderboardUnavailable,
});

function LeaderboardUnavailable() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:py-24">
      <section className="surface-card px-6 py-12 text-center sm:px-12">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ShieldCheck className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-6 text-sm font-semibold text-primary">{t("nav.leaderboard")}</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{t("leaderboard.unavailableTitle")}</h1>
        <p className="mx-auto mt-5 max-w-lg leading-relaxed text-muted-foreground">{t("leaderboard.unavailableDescription")}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild className="rounded-full">
            <Link to="/portfolio">{t("leaderboard.goPortfolio")}<ArrowRight className="size-4" aria-hidden="true" /></Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/universities"><GraduationCap className="size-4" aria-hidden="true" />{t("leaderboard.goUniversities")}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
