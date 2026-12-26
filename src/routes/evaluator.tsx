import { translate, localizedError } from "@/lib/i18n";
import { explainKzSummary, KZ_SOURCE, type KzSummary } from '@/lib/scoring-kz';
import { useLanguage } from "@/lib/language";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles, TrendingUp, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ZAxis,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { getProfileScores, evaluateProfile } from "@/lib/ai.functions";
import { localizeEvaluation, type StoredEvaluation } from "@/lib/evaluation-language";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/evaluator")({
  head: () => ({
    meta: [
      { title: translate("en", "text.050") },
      {
        name: "description",
        content:
          translate("en", "text.051"),
      },
      { property: "og:title", content: "AI Admissions Evaluator — Join&Acquire" },
      {
        property: "og:description",
        content: translate("en", "text.052"),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Evaluator,
});

type CountryResult = {
  country: string;
  probability: number | null;
  classification: string | null;
  comment: string;
  kz?: KzSummary;
};

// Deterministic synthetic demonstration; these are not historical applicant records.
function benchmarkCloud() {
  const pts: { gpa: number; score: number }[] = [];
  let seed = 42;
  for (let i = 0; i < 620; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const r1 = (seed / 2147483648) * 2 - 1;
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const r2 = seed / 2147483648;
    const gpa = Math.min(4, Math.max(2.4, 3.55 + r1 * 0.45));
    const score = Math.min(99, Math.max(15, (gpa - 2.4) * 45 + r2 * 34));
    pts.push({ gpa: Number(gpa.toFixed(2)), score: Math.round(score) });
  }
  return pts;
}

const CLOUD = benchmarkCloud();

function Evaluator() {
  const { t, lang, countryLabel } = useLanguage();
  const { user, loading } = useAuth();
  const run = useServerFn(evaluateProfile);
  const compute = useServerFn(getProfileScores);
  const [scores, setScores] = useState<Awaited<ReturnType<typeof getProfileScores>> | null>(null);
  const [evaluation, setEvaluation] = useState<StoredEvaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [gpa, setGpa] = useState<number | null>(null);
  const localized = useMemo(
    () => (evaluation ? localizeEvaluation(evaluation, lang) : null),
    [evaluation, lang],
  );

  const load = useCallback(async () => {
    if (!user) return;
    const [{ data }, prof] = await Promise.all([
      supabase
        .from("ai_evaluations")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("profiles").select("gpa_unweighted").eq("id", user.id).maybeSingle(),
    ]);
    setEvaluation(data);
    try { setScores(await compute()); } catch (err) { toast.error(localizedError(err, lang, "text.054")); }
    setGpa(prof.data?.gpa_unweighted ? Number(prof.data.gpa_unweighted) : null);
  }, [user, compute]);

  useEffect(() => {
    void load();
  }, [load]);

  async function evaluate() {
    setBusy(true);
    try {
      const result = await run({ data: { lang } });
      setEvaluation(result);
      setScores(await compute());
      toast.success(t("text.053"));
    } catch (err) {
      toast.error(localizedError(err, lang, "text.054"));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">{t("text.055")}</h1>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/auth">{t("text.056")}</Link>
        </Button>
      </div>
    );
  }

  const countries: CountryResult[] = scores ? Object.entries(scores.countries).map(([country, result]) => ({ country, probability: result.probability, classification: result.classification, comment: result.kz ? explainKzSummary(result.kz, lang) : localized?.countries.find(c => c.country === country)?.comment ?? "", ...(result.kz ? { kz: result.kz } : {}) })) : localized?.countries ?? [];
  const score = scores?.total ?? evaluation?.holistic_score ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">{t("page.evaluatorTitle")}</h1>
          <p className="mt-2 text-muted-foreground">
            
            {t("text.057")}
          </p>
        </div>
        <Button className="rounded-full" onClick={evaluate} disabled={busy}>
          {busy ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />  {t("text.058")}
            </>
          ) : (
            <>
              <Sparkles className="mr-2 size-4" />  {t("text.059")}
            </>
          )}
        </Button>
      </div>

      <p className="mt-5 text-sm text-muted-foreground">{t("scoring.notice")}</p>
      {!evaluation && !scores && !busy && (
        <div className="surface-card mt-10 p-10 text-center">
          <p className="text-muted-foreground">
            
            {t("text.060")}
          </p>
          <Button asChild variant="outline" className="mt-5 rounded-full">
            <Link to="/portfolio">{t("text.061")}</Link>
          </Button>
        </div>
      )}

      {evaluation && scores && <p className="mt-4 text-sm text-muted-foreground">{t("scoring.legacy")}</p>}
      {evaluation && localized && !localized.hasSavedTranslation && (
        <p className="mt-5 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          {t("evaluator.legacyLanguage")}
        </p>
      )}

      {(scores || (evaluation && localized)) && (
        <div className="mt-10 grid gap-6">
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <div className="surface-card p-7 text-center">
              <p className="text-sm font-medium text-muted-foreground">{t("evaluator.holisticScore")}</p>
              <p className="mt-3 font-display text-6xl font-extrabold text-primary">{score}/100</p>
              <Progress value={score} className="mt-5" />
              {scores && <div className="mt-5 grid gap-2 text-left text-xs" data-testid="score-breakdown">
                {([['academics', 0.35], ['tests', 0.25], ['honors', 0.2], ['ecs', 0.2]] as const).map(([key, weight]) => <div key={key} className="flex justify-between"><span>{t(`scoring.${key}`)}</span><span>{(scores.breakdown[key] * weight).toFixed(1)} / {weight * 100}</span></div>)}
              </div>}
              {!evaluation && <Button className="mt-5 rounded-full" onClick={evaluate} disabled={busy}>{t("text.059")}</Button>}
              <p className="mt-4 text-sm text-muted-foreground">{localized?.summary}</p>
            </div>

            <div className="surface-card p-7">
              <h2 className="text-lg font-bold">{t("text.062")}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("scoring.country")} {t("scoring.cutoff")}</p>
              <div className="mt-5 grid gap-4">
                {countries.map((c) => (
                  <div key={c.country}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{countryLabel(c.country)}</span>
                      <span className="flex items-center gap-2">
                        <Badge
                          className="rounded-full"
                          variant={
                            c.classification === "Safety"
                              ? "default"
                              : c.classification === "Match"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {c.kz?.basis && <>{t(`kz.${c.kz.basis}`)} · </>}{c.classification === null ? t("scoring.noData") : t(c.classification === "Safety" ? "university.safety" : c.classification === "Match" ? "university.match" : "university.reach")}
                        </Badge>
                        <span className="font-bold text-primary">{c.probability === null ? "—" : `${c.probability}%`}</span>
                      </span>
                    </div>
                    {c.probability !== null && <Progress value={c.probability} className="mt-2" />}
                    <p className="mt-2 text-xs text-muted-foreground">{c.comment}</p>
                    {c.kz && c.kz.basis !== 'nu' && <div className="mt-2 text-xs text-muted-foreground"><p>{t('kz.notice')}</p><a className="text-primary underline" href={KZ_SOURCE} target="_blank" rel="noreferrer">{t('kz.source')}</a></div>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <FeedbackCard
              icon={CheckCircle2}
              title={t("text.063")}
              items={localized?.strengths ?? []}
              tone="text-lime"
            />
            <FeedbackCard
              icon={AlertTriangle}
              title={t("text.064")}
              items={localized?.gaps ?? []}
              tone="text-destructive"
            />
            <FeedbackCard
              icon={TrendingUp}
              title={t("text.065")}
              items={localized?.missing_items ?? []}
              tone="text-primary"
            />
          </div>

          <div className="surface-card p-7">
            <h2 className="text-lg font-bold">{t("text.066")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("text.067")}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{t("benchmark.disclaimer")}</p>
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeOpacity={0.7} />
                  <XAxis
                    type="number"
                    dataKey="gpa"
                    name="GPA"
                    domain={[2.4, 4]}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={{ stroke: "var(--border)" }}
                    tickLine={{ stroke: "var(--border)" }}
                  />
                  <YAxis
                    type="number"
                    dataKey="score"
                    name={t("evaluator.holisticScore")}
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                    axisLine={{ stroke: "var(--border)" }}
                    tickLine={{ stroke: "var(--border)" }}
                  />
                  <ZAxis range={[35, 35]} />
                  <Tooltip cursor={{ strokeDasharray: "3 3" }} />
                  <Scatter data={CLOUD} fill="var(--color-primary)" fillOpacity={0.25} />
                  <Scatter
                    data={[{ gpa: gpa ?? 3.6, score: score }]}
                    fill="var(--color-lime)"
                    shape="star"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FeedbackCard({
  icon: Icon,
  title,
  items,
  tone,
}: {
  icon: React.ElementType;
  title: string;
  items: string[];
  tone: string;
}) {
  return (
    <div className="surface-card p-6">
      <h3 className={"flex items-center gap-2 font-bold " + tone}>
        <Icon className="size-4" /> {title}
      </h3>
      <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
        {items.length === 0 && <li>—</li>}
        {items.map((i, idx) => (
          <li key={idx} className="flex gap-2">
            <span className="text-primary">•</span>
            <span>{i}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
