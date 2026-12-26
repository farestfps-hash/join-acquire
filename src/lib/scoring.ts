import type { AdmissionRequirement } from './universities';
import { estimateKz, summarizeKz, explainKz, explainKzSummary, type KzResult, type KzSummary } from './scoring-kz';
export const SCORING_VERSION = "claude-v1";
// Join&Acquire: детерминированная модель оценки (v1, коэффициенты экспертные, не откалиброваны)
export type Region = 'USA' | 'Hong Kong' | 'Kazakhstan' | 'Europe';
export type Class = 'Safety' | 'Match' | 'Reach';

export interface Profile {
  gpa_unweighted: number; gpa_scale: '4.0' | '5.0';
  sat_score?: number; act_score?: number; unt_score?: number; nuet_score?: number;
  english_test: 'IELTS' | 'TOEFL' | 'Duolingo' | null; english_score?: string;
  annual_budget: number; budget_currency: 'USD' | 'KZT' | 'EUR';
  needs_full_aid: boolean;
}
export interface AP { subject: string; score?: number; status: 'completed' | 'planned' }
export interface Honor { name: string; level: 'International' | 'National' | 'Regional' | 'City' | 'School'; placement: string }
export interface Activity { title: string; role: string; hours_per_week: number; years_active: number; key_impact?: string }
export interface University {
  id: string; name: string; country: string; qs: number | null;
  acceptance?: string | null; gpa: string | null; sat?: string | null; act?: string | null;
  unt?: string | null; nuet?: string | null; aid: string; tuition: string;
  // Необязательные поля: чем больше заполнено, тем точнее оценка
  acceptance_intl?: string; ielts_min?: number; need_blind_intl?: boolean;
  unt_grant_cutoff?: number;   // проходной на грант прошлого года по специальности
  nuet_cutoff?: number;        // реальный проходной, не минимальный
  admission_requirements?: AdmissionRequirement[];
}
export interface Odds {
  kz?: KzResult;
  probability: number | null; classification: Class | null; confidence: 'low' | 'medium';
  explanation: string;
  eligibility?: 'passes' | 'fails' | 'missing-score' | 'multiple';
  activityPeriodInvalid?: boolean;
  breakdown: { baseOdds: number; academicDelta: number; testDelta: number; honorsBonus: number; ecBonus: number; aidPenalty: number };
}

const clip = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const logit = (p: number) => Math.log(p / (1 - p));
const pct = (p: number) => Math.round(clip(p, 0.03, 0.96) * 100);
const nums = (s: string | null | undefined) => (s?.match(/\d+(\.\d+)?/g) ?? []).map(Number);
const diminishing = (xs: number[]) =>
  Math.min(1, [...xs].sort((a, b) => b - a).reduce((s, x, i) => s + x / 2 ** i, 0));

const gpa4 = (p: Profile) => clip(p.gpa_scale === '5.0' ? p.gpa_unweighted - 1 : p.gpa_unweighted, 0, 4);

function english(p: Profile): number {
  const x = Number(p.english_score);
  if (!p.english_test || !Number.isFinite(x) || x <= 0) return 0;
  if (p.english_test === 'IELTS') return clip((x - 5) / 3.5);
  if (p.english_test === 'Duolingo') return clip((x - 90) / 60);
  // TOEFL: новая шкала 1–6 (с 2026) или старая 0–120
  return x <= 6 ? clip((x - 3) / 3) : clip((x - 60) / 55);
}

export function honorsIndex(honors: Honor[]): number {
  const level = { School: 0.1, City: 0.2, Regional: 0.35, National: 0.65, International: 1 };
  const place: Record<string, number> = {
    '1st Place': 1, Gold: 1, '2nd Place': 0.85, Silver: 0.85,
    '3rd Place': 0.7, Bronze: 0.7, 'Honorable Mention': 0.5, Participant: 0.25,
  };
  return diminishing(honors.map(h => (level[h.level] ?? 0) * (place[h.placement] ?? 0.25)));
}

export function ecIndex(list: Activity[]): number {
  return diminishing(list.map(a => {
    const role = /founder|основател/i.test(a.role) ? 1 : /captain|lead|капитан|лидер/i.test(a.role) ? 0.85 : 0.45;
    const depth = clip((a.hours_per_week * a.years_active) / 20);
    const impact = /\d/.test(a.key_impact ?? '') ? 1 : 0.7; // есть измеримый результат
    return role * (0.4 + 0.6 * depth) * impact;
  }));
}

export function holisticScore(p: Profile, aps: AP[], honors: Honor[], ecs: Activity[]) {
  const ap = clip(aps.filter(a => a.status === 'completed' && (a.score ?? 0) >= 3)
    .reduce((s, a) => s + (a.score! - 2) / 3, 0) / 5);
  const academics = 0.85 * clip((gpa4(p) - 2) / 2) + 0.15 * ap;
  const exam = Math.max(0,
    p.sat_score ? clip((p.sat_score - 1000) / 600) : 0,
    p.act_score ? clip((p.act_score - 19) / 17) : 0,
    p.unt_score ? clip((p.unt_score - 50) / 90) : 0,
    p.nuet_score ? clip((p.nuet_score - 100) / 100) : 0);
  const tests = 0.75 * exam + 0.25 * english(p);
  const h = honorsIndex(honors), e = ecIndex(ecs);
  const r = (x: number) => Math.round(x * 100);
  return {
    total: r(0.35 * academics + 0.25 * tests + 0.2 * h + 0.2 * e),
    breakdown: { academics: r(academics), tests: r(tests), honors: r(h), ecs: r(e) },
  };
}

export const regionOf = (u: University): Region =>
  u.country === 'USA' || u.country === 'Hong Kong' || u.country === 'Kazakhstan' ? u.country : 'Europe';

const WEIGHTS: Record<Region, { a: number; t: number; h: number; e: number }> = {
  USA: { a: 0.35, t: 0.45, h: 1.0, e: 1.2 },
  'Hong Kong': { a: 0.6, t: 0.9, h: 0.8, e: 0.4 },
  Europe: { a: 0.7, t: 0.5, h: 0.6, e: 0.2 },
  Kazakhstan: { a: 0.4, t: 0.8, h: 0.8, e: 0.2 },
};
// Aid policy must be supplied explicitly; do not infer it from a university name.

const classify = (prob: number, rate: number | null): Class =>
  rate !== null && rate < 0.15 ? 'Reach' : prob >= 65 ? 'Safety' : prob >= 35 ? 'Match' : 'Reach';

export function estimateUniversityOdds(
  u: University, p: Profile, aps: AP[], honors: Honor[], ecs: Activity[],
): Odds {
  const region = regionOf(u);
  const zero = { baseOdds: 0, academicDelta: 0, testDelta: 0, honorsBonus: 0, ecBonus: 0, aidPenalty: 0 };
  const none = (explanation: string): Odds =>
    ({ probability: null, classification: null, confidence: 'low', explanation, breakdown: zero });

  if (u.ielts_min && !(p.english_test === 'IELTS' && Number(p.english_score) >= u.ielts_min))
    return none(`Нужно подтвердить английский: IELTS от ${u.ielts_min} (или эквивалент на сайте вуза).`);

  const h = honorsIndex(honors);
  const rateText = u.acceptance_intl ?? u.acceptance;
  const firstRate = nums(rateText)[0];
  const rate = firstRate !== undefined ? clip(firstRate / 100, 0.01, 0.95) : null;

  // Казахстан: конкурс баллов, а не холистический отбор
  if (region === 'Kazakhstan') {
    if (u.id !== 'kimep-university') {
      const kz = estimateKz(u.id, p, u.admission_requirements);
      return { ...none(explainKz(kz, 'en')), classification: kz.classification, kz, ...(kz.eligibility ? { eligibility: kz.eligibility } : {}) };
    }
    const requirements = u.admission_requirements ?? [];
    const requirement = requirements[0];
    if (!requirement) return none('Missing verified admissions thresholds.');
    if (requirements.length > 1) return { ...none('Program-specific minimums; check each threshold.'), eligibility: 'multiple' };
    const score = requirement.test_type === 'NUET' ? p.nuet_score : p.unt_score;
    return { ...none('Total-score minimum only; subject requirements and competition must be checked separately.'),
      eligibility: score === undefined ? 'missing-score' : score >= requirement.minimum_score ? 'passes' : 'fails' };
  }

  // Остальные: логистическая модель
  const qs = u.qs ? 0.08 + 0.77 * Math.min(1, Math.log10(u.qs) / 3) : 0.5;
  const r = rate ?? clip(qs, 0.05, 0.9);
  const w = WEIGHTS[region];

  const reqGpa = nums(u.gpa)[0];
  const dA = reqGpa && reqGpa <= 4 ? clip((gpa4(p) - reqGpa) / 0.2, -3, 1) : 0;

  const range = (s: string | null | undefined, plus: number, spread: number) => {
    const v = nums(s);
    const first = v[0];
    if (first === undefined) return null;
    if (!v.length) return null;
    return v.length > 1
      ? { mid: (first + (v[1] ?? first)) / 2, sd: Math.max(spread / 2, ((v[1] ?? first) - first) / 1.35) }
      : { mid: first + plus, sd: spread };
  };
  const sat = range(u.sat, 50, 80), act = range(u.act, 1, 2);
  const deltas: number[] = [];
  if (sat && p.sat_score) deltas.push((p.sat_score - sat.mid) / sat.sd);
  if (act && p.act_score) deltas.push((p.act_score - act.mid) / act.sd);
  let dT = deltas.length ? clip(Math.max(...deltas), -3, 1.5) : 0;
  const strongAp = aps.filter(a => a.status === 'completed' && (a.score ?? 0) >= 4).length;
  if (region === 'Hong Kong' && !deltas.length && strongAp < 3) dT = -1;

  // «Типичный абитуриент»: чем селективнее вуз, тем выше ожидания
  const zBase = logit(r);
  const zA = zBase + w.a * dA;
  const zT = zA + w.t * dT;
  const zH = zT + w.h * (h - 0.6 * (1 - r));
  const zE = zH + w.e * (ecIndex(ecs) - 0.7 * (1 - r));
  const needBlind = u.need_blind_intl === true;
  const aidHit = region === 'USA' && p.needs_full_aid && !needBlind;
  const z = aidHit ? zE - Math.log(3) : zE; // допущение: шансы (odds) в 3 раза ниже

  const prob = pct(sigmoid(z));
  const d = (to: number, from: number) => Math.round((sigmoid(to) - sigmoid(from)) * 100);
  const noAid = p.needs_full_aid && /no aid/i.test(u.aid);
  return {
    probability: prob,
    classification: classify(prob, rate),
    confidence: rate !== null && reqGpa ? 'medium' : 'low',
    explanation: (rate === null ? 'Нет acceptance rate: база оценена по QS. ' : '') +
      (noAid ? 'Внимание: вуз не даёт помощи, учиться может быть не по карману.' : 'Ориентировочная оценка.'),
    breakdown: {
      baseOdds: Math.round(r * 100), academicDelta: d(zA, zBase), testDelta: d(zT, zA),
      honorsBonus: d(zH, zT), ecBonus: d(zE, zH), aidPenalty: d(z, zE),
    },
  };
}

// Страна = медиана по вузам каталога, где расчёт возможен
export function countryProbabilities(
  unis: University[], p: Profile, aps: AP[], honors: Honor[], ecs: Activity[],
) {
  const regions: Region[] = ['USA', 'Hong Kong', 'Kazakhstan', 'Europe'];
  return Object.fromEntries(regions.map(region => {
    if (region === 'Kazakhstan') {
      const selected = unis.filter(u => regionOf(u) === region);
      const kz = summarizeKz(p, selected.map(u => u.id), selected.find(u => u.id === 'nazarbayev-university')?.admission_requirements);
      return [region, { probability: null, classification: kz.classification, explanation: explainKzSummary(kz, 'en'), kz }];
    }
    const res = unis.filter(u => regionOf(u) === region)
      .map(u => estimateUniversityOdds(u, p, aps, honors, ecs))
      .filter(o => o.probability !== null);
    if (!res.length)
      return [region, { probability: null, classification: null, explanation: 'Недостаточно данных.' }];
    const v = res.map(o => o.probability!).sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    const median = v.length % 2 ? (v[m] ?? 0) : Math.round(((v[m - 1] ?? 0) + (v[m] ?? 0)) / 2);
    const count = (c: Class) => res.filter(o => o.classification === c).length;
    return [region, {
      probability: median, classification: classify(median, null),
      explanation: `Медиана по ${v.length} вузам каталога. Safety: ${count('Safety')}, Match: ${count('Match')}, Reach: ${count('Reach')}.`,
    }];
  })) as Record<Region, { probability: number | null; classification: Class | null; explanation: string; kz?: KzSummary }>;
}
