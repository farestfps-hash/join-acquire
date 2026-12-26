import { translate, localizedError, type Lang } from "@/lib/i18n";
import { useLanguage } from "@/lib/language";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles, CalendarPlus, Trophy, Wallet, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { localizeMatches, type UniversityMatches } from "@/lib/guidance-language";
import { matchUniversities } from "@/lib/ai.functions";
import { UNIVERSITIES, COUNTRY_LIST, type Country, type University } from "@/lib/universities";
import { localizeUniversity } from "@/lib/universities.en";
import { KzComparison } from '@/components/kz-comparison';
import { UniversityVisual } from "@/components/university-visual";
import { estimateOdds, type Odds } from "@/lib/match";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/universities")({
  head: () => ({
    meta: [
      { title: translate("en", "text.212") },
      {
        name: "description",
        content:
          translate("en", "text.213"),
      },
      { property: "og:title", content: "University Match & Database — Join&Acquire" },
      {
        property: "og:description",
        content: translate("en", "text.214"),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UniversitiesPage,
});

const CLS_STYLE: Record<NonNullable<Odds["classification"]>, string> = {
  Safety: "bg-lime/20 text-lime border-lime/40",
  Match: "bg-primary/10 text-primary border-primary/30",
  Reach: "bg-destructive/10 text-destructive border-destructive/30",
};

function oddsLabel(odds: Pick<Odds, 'classification' | 'probability' | 'eligibility' | 'activityPeriodInvalid' | 'kz'> | null, lang: Lang) {
  if (odds?.activityPeriodInvalid) return translate(lang, 'activity.correctPeriod');
  if (odds?.kz?.basis) return `${translate(lang, `kz.${odds.kz.basis}`)} · ${odds.classification ? translate(lang, odds.classification === 'Safety' ? 'university.safety' : odds.classification === 'Match' ? 'university.match' : 'university.reach') : translate(lang, 'admissions.uncalculated')}`;
  if (odds?.eligibility) return translate(lang, odds.eligibility === 'passes' ? 'admissions.passes' : odds.eligibility === 'fails' ? 'admissions.fails' : odds.eligibility === 'multiple' ? 'admissions.multiple' : 'admissions.scoreNeeded');
  if (!odds?.classification || odds.probability === null) return translate(lang, 'admissions.uncalculated');
  return `${translate(lang, odds.classification === 'Safety' ? 'university.safety' : odds.classification === 'Match' ? 'university.match' : 'university.reach')} · ${odds.probability}%`;
}

const missingKazakhstan = UNIVERSITIES.filter(uni => uni.country === 'Kazakhstan' && !uni.admission_requirements?.length);

function UniversitiesPage() {
  const { t, lang, countryLabel } = useLanguage();
  const { user } = useAuth();
  const run = useServerFn(matchUniversities);
  const [country, setCountry] = useState<Country | "Все">("Все");
  const [profile, setProfile] = useState<any>({});
  const [aps, setAps] = useState<Record<string, unknown>[]>([]);
  const [honors, setHonors] = useState<Record<string, unknown>[]>([]);
  const [ecs, setEcs] = useState<Record<string, unknown>[]>([]);
  const [active, setActive] = useState<University | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiResult, setAi] = useState<UniversityMatches | null>(null);
  const ai = aiResult ? localizeMatches(aiResult, lang) : null;
  const activeUniversity = active ? localizeUniversity(UNIVERSITIES.find((uni) => uni.id === active.id) ?? active, lang) : null;

  const load = useCallback(async () => {
    if (!user) return;
    const [p, a, h, e] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("ap_exams").select("subject,score,status").eq("user_id", user.id),
      supabase.from("olympiads_honors").select("name,level,placement,role").eq("user_id", user.id),
      supabase.from("extracurriculars").select("title,role,hours_per_week,years_active,key_impact").eq("user_id", user.id),
    ]);
    setProfile(p.data ?? {});
    setAps(a.data ?? []);
    setHonors(h.data ?? []);
    setEcs(e.data ?? []);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const list = useMemo(
    () =>
      UNIVERSITIES.filter((u) => country === "Все" || u.country === country)
        .map((u) => ({ uni: localizeUniversity(u, lang), odds: user ? estimateOdds(u, profile, aps, honors, ecs) : null }))
        .sort((a, b) => (a.uni.qs ?? Infinity) - (b.uni.qs ?? Infinity)),
    [country, profile, aps, honors, ecs, lang, user],
  );

  async function generateMatch() {
    if (!user) return;
    setBusy(true);
    try {
      const catalog = UNIVERSITIES.map((u) => `${u.name} (${u.country})`);
      const res = await run({ data: { catalog, lang } });
      setAi(res);
      toast.success(t("text.215"));
    } catch (err) {
      toast.error(localizedError(err, lang, "text.216"));
    } finally {
      setBusy(false);
    }
  }

  async function addDeadline(uni: University, d: { label: string; date: string }) {
    if (!user) {
      toast.error(t("text.217"));
      return;
    }
    const { error } = await supabase.from("calendar_events").insert({
      user_id: user.id,
      title: `${uni.name} — ${d.label} (${t("university.estimatedDeadline")})`,
      description: t("text.218", { city: uni.city }),
      event_date: d.date,
      event_type: "deadline",
      color: "red",
    } as any);
    if (error) {
      toast.error(t("text.256"));
      return;
    }
    toast.success(t("text.219"));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-extrabold">{t("page.universitiesTitle")}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        
        {t("text.220")}
      </p>

      <p className="mt-3 text-xs text-muted-foreground">{t("scoring.notice")}</p>
      {/* AI match */}
      <section className="surface-card mt-8 p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="size-5 text-primary" />  {t("text.221")}
          </h2>
          {user ? (
            <Button className="rounded-full" onClick={generateMatch} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />  {t("text.222")}
                </>
              ) : (
                t("text.223")
              )}
            </Button>
          ) : (
            <Button asChild className="rounded-full">
              <Link to="/auth">{t("text.224")}</Link>
            </Button>
          )}
        </div>

        {ai?.advice && <p className="mt-4 text-sm text-muted-foreground">{ai.advice}</p>}
        {ai && ai.matches.length > 0 && (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {ai.matches.map((m, i) => (
              <div key={i} className="rounded-2xl border border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold leading-tight">{m.university}</p>
                  <Badge
                    variant="outline"
                    className={"rounded-full " + (CLS_STYLE[m.classification as never] ?? "")}
                  >
                    {oddsLabel(m, lang)}
                  </Badge>
                </div>
                {m.kz && <KzComparison result={m.kz} />}
                <p className="mt-1 text-xs text-muted-foreground">{countryLabel(m.country)}</p>
                <p className="mt-2 text-sm text-muted-foreground">{m.reason}</p>
                {m.budget_fit && (
                  <p className="mt-2 flex gap-2 text-xs text-muted-foreground">
                    <Wallet className="size-3.5 shrink-0" />
                    {m.budget_fit}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
        {!ai && (
          <p className="mt-4 text-sm text-muted-foreground">
            
            {t("text.225")}
          </p>
        )}
        {ai && ai.matches.length === 0 && <p role="status" className="mt-4 text-sm text-muted-foreground">{t('admissions.emptyMatches')}</p>}
      </section>

      <details className="surface-card mt-6 p-5">
        <summary className="cursor-pointer font-semibold">{t('admissions.missingTitle', { count: missingKazakhstan.length })}</summary>
        <p className="mt-3 text-sm text-muted-foreground">{t('admissions.noSource')}</p>
        <ul className="mt-3 list-inside list-disc text-sm">{missingKazakhstan.map(uni => <li key={uni.id}>{uni.name}</li>)}</ul>
      </details>

      {/* Explorer */}
      <div className="mt-10 flex flex-wrap gap-2">
        {(["Все", ...COUNTRY_LIST] as const).map((c) => (
          <Button
            variant="outline"
            aria-pressed={country === c}
            key={c}
            onClick={() => setCountry(c as Country | "Все")}
            className={
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors " +
              (country === c
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-secondary")
            }
          >
            {c === "Все" ? t("common.all") : countryLabel(c)}
          </Button>
        ))}
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {list.map(({ uni, odds }) => (
          <article key={uni.id} className="surface-card overflow-hidden">
            <div className="relative">
              <UniversityVisual uni={uni} />
              <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-bold">
                {uni.qsLabel ? `QS 2027 · #${uni.qsLabel}` : t("university.qsUnranked")}
              </span>
            </div>
            <div className="p-5">
              <h3 className="text-base font-bold leading-tight">{uni.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {uni.city} · {countryLabel(uni.country)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={"rounded-full " + (odds?.classification ? CLS_STYLE[odds.classification] : '')}>
                  {oddsLabel(odds, lang)}
                </Badge>
                <span className="text-xs text-muted-foreground">GPA {uni.gpa}</span>
              </div>
              {odds?.kz && <KzComparison result={odds.kz} />}
              <Button
                variant="outline"
                className="mt-4 w-full rounded-full"
                onClick={() => setActive(uni)}
              >
                
                {t("text.227")}
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          {activeUniversity && (
            <UniDetails
              uni={activeUniversity}
              testScores={profile}
              odds={user ? estimateOdds(UNIVERSITIES.find(u => u.id === activeUniversity.id) ?? activeUniversity, profile, aps, honors, ecs) : null}
              onAddDeadline={(d) => addDeadline(activeUniversity, d)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UniDetails({
  uni,
  odds,
  testScores,
  onAddDeadline,
}: {
  uni: University;
  odds: Odds | null;
  testScores: Record<string, unknown>;
  onAddDeadline: (d: { label: string; date: string }) => void;
}) {
  const { t, lang, countryLabel } = useLanguage();
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-3 text-xl">
          {uni.name}
          <Badge variant="outline" className="rounded-full">
            <Trophy className="mr-1 size-3.5" /> {uni.qsLabel ? `QS 2027 · #${uni.qsLabel}` : t("university.qsUnranked")}
          </Badge>
        </DialogTitle>
        <DialogDescription>
          {uni.city} · {countryLabel(uni.country)}
        </DialogDescription>
      </DialogHeader>

      <UniversityVisual key={uni.id} uni={uni} detail />

      <div className="rounded-2xl border border-border p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">{uni.country === 'Kazakhstan' ? t('admissions.title') : t("text.229")}</span>
          <Badge variant="outline" className={"rounded-full " + (odds?.classification ? CLS_STYLE[odds.classification] : '')}>
            {oddsLabel(odds, lang)}
          </Badge>
        </div>
        {odds?.probability != null && <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${odds?.probability ?? 0}%` }} />
        </div>}
        <p className="mt-2 text-xs text-muted-foreground">
          
          {uni.country === 'Kazakhstan' ? t('admissions.notice') : <>{t("scoring.notice")} {odds?.confidence === "low" && t("scoring.low")}</>}
        </p>
      </div>

      {odds?.kz && <KzComparison result={odds.kz} detail />}

      {uni.country === 'Kazakhstan' && <section>
        <h4 className="text-sm font-bold">{t('admissions.title')}</h4>
        <p className="mt-2 text-xs text-muted-foreground">{t('admissions.notice')}</p>
        {!uni.admission_requirements?.length && <p className="mt-3 text-sm">{t('admissions.noSource')}</p>}
        {uni.admission_requirements?.map(requirement => {
          const value = testScores[requirement.test_type === 'NUET' ? 'nuet_score' : 'unt_score'];
          const hasScore = value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
          return <div key={requirement.scope} className="mt-3 rounded-xl border border-border p-3 text-sm">
            <p className="font-semibold">{requirement.test_type} ≥ {requirement.minimum_score} · {t('admissions.year', { year: requirement.data_year })}</p>
            <p className="mt-1">{t(`admissions.${requirement.scope}`)}</p>
            <p className="mt-2 font-medium">{t(!hasScore ? 'admissions.scoreNeeded' : Number(value) >= requirement.minimum_score ? 'admissions.passes' : 'admissions.fails')}</p>
            <a className="mt-2 inline-block text-primary underline" href={requirement.official_source} target="_blank" rel="noreferrer">{t('admissions.source')}</a>
          </div>;
        })}
      </section>}

      <section>
        <h4 className="flex items-center gap-2 text-sm font-bold">
          <GraduationCap className="size-4 text-primary" />  {t("text.231")}
        </h4>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <Row k="GPA" v={uni.gpa} />
          <Row k="SAT" v={uni.sat} />
          <Row k="ACT" v={uni.act} />
          <Row k="AP" v={uni.ap} />
          <Row k={t("text.232")} v={uni.unt} />
          <Row k="NUET" v={uni.nuet} />
          <Row k={t("text.233")} v={uni.english} />
          <Row k={t("university.tuition")} v={uni.tuition} />
          <Row k={t("text.235")} v={uni.aid} />
        </dl>
      </section>

      <section>
        <h4 className="text-sm font-bold">{t("text.236")}</h4>
        <div className="mt-2 grid gap-2">
          {uni.deadlines.map((d) => (
            <div
              key={d.label}
              className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-2"
            >
              <div>
                <p className="text-sm font-medium">{d.label}</p>
                <p className="text-xs text-muted-foreground">{d.date} · {t("university.estimatedDeadline")}</p>
              </div>
              <Button size="sm" variant="ghost" className="rounded-full text-primary" onClick={() => onAddDeadline(d)}>
                <CalendarPlus className="mr-1 size-4" />  {t("university.addToCalendar")}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h4 className="text-sm font-bold">{t("text.237")}</h4>
        <p className="mt-2 text-sm text-muted-foreground">{uni.overview}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {uni.programs.map((p) => (
            <Badge key={p} variant="secondary" className="rounded-full">
              {p}
            </Badge>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{t("text.238")} </span>
          {uni.strategy}
        </p>
      </section>
    </>
  );
}

function Row({ k, v }: { k: string; v: string | undefined }) {
  if (!v) return null;
  return (
    <div className="rounded-xl bg-secondary/60 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="text-sm font-medium">{v}</dd>
    </div>
  );
}
