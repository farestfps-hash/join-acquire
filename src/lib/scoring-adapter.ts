import { countryProbabilities, holisticScore, SCORING_VERSION, type AP, type Honor, type Activity, type Profile, type University } from './scoring';
import { UNIVERSITIES, type University as CatalogueUniversity } from './universities';
import { parseActivityPeriod, isActivityPeriodMissing, ActivityPeriodError } from './activity-period';

type Row = Record<string, unknown>;
export type ScoringBundle = { profile: Row; ap_exams: Row[]; olympiads_honors: Row[]; extracurriculars: Row[] };
const text = (x: unknown) => typeof x === 'string' ? x : '';
const number = (x: unknown) => x !== null && x !== '' && x !== undefined && Number.isFinite(Number(x)) ? Number(x) : undefined;
export function scoringInputs(bundle: ScoringBundle) {
  const row = bundle.profile;
  const test = text(row['english_test']);
  const profile: Profile = {
    gpa_unweighted: number(row['gpa_unweighted']) ?? 0,
    gpa_scale: row['gpa_scale'] === '5.0' ? '5.0' : '4.0',
    english_test: test === 'IELTS' || test === 'TOEFL' || test === 'Duolingo' ? test : null,
    annual_budget: number(row['annual_budget']) ?? 0,
    budget_currency: row['budget_currency'] === 'KZT' ? 'KZT' : row['budget_currency'] === 'EUR' ? 'EUR' : 'USD',
    needs_full_aid: row['needs_full_aid'] === true,
  };
  for (const key of ['sat_score', 'act_score', 'unt_score', 'nuet_score'] as const) {
    const value = number(row[key]); if (value !== undefined) profile[key] = value;
  }
  if (row['english_score'] !== null && row['english_score'] !== undefined) profile.english_score = String(row['english_score']);
  const aps: AP[] = bundle.ap_exams.map(a => ({ subject: text(a['subject']), status: a['status'] === 'taken' || a['status'] === 'completed' ? 'completed' : 'planned', ...(number(a['score']) !== undefined ? { score: number(a['score'])! } : {}) }));
  const honors: Honor[] = bundle.olympiads_honors.map(h => {
    const raw = text(h['placement']) || text(h['role']);
    const placement = /gold|золот|алтын|1st|1\s*(мест|орын)/i.test(raw) ? 'Gold' : /silver|серебр|күміс|2nd|2\s*(мест|орын)/i.test(raw) ? 'Silver' : /bronze|бронз|қола|3rd|3\s*(мест|орын)/i.test(raw) ? 'Bronze' : /honorable mention/i.test(raw) ? 'Honorable Mention' : raw;
    const level = text(h['level']);
    return { name: text(h['name']), level: level === 'International' || level === 'National' || level === 'Regional' || level === 'City' ? level : 'School', placement };
  });
  const ecs: Activity[] = bundle.extracurriculars.filter(e => !isActivityPeriodMissing(e['years_active'])).map(e => {
    const years = parseActivityPeriod(e['years_active']);
    if (years === null) throw new ActivityPeriodError();
    return { title: text(e['title']), role: text(e['role']), hours_per_week: Math.max(0, number(e['hours_per_week']) ?? 0), years_active: years, key_impact: text(e['key_impact']) };
  });
  return { profile, aps, honors, ecs };
}
// Only explicit supplied catalogue fields are passed. QS is a heuristic, never acceptance data.
export function scoringUniversity(u: CatalogueUniversity): University { return { ...u, acceptance: u.acceptance ?? null }; }
export function calculateScores(bundle: ScoringBundle) {
  const { profile, aps, honors, ecs } = scoringInputs(bundle);
  return { version: SCORING_VERSION, ...holisticScore(profile, aps, honors, ecs), countries: countryProbabilities(UNIVERSITIES.map(scoringUniversity), profile, aps, honors, ecs) };
}
