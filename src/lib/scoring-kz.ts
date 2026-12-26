import type { AdmissionRequirement } from './universities';
import { translate, type Lang } from './i18n';

export type KzClass = 'Safety' | 'Match' | 'Reach';
export const KZ_SOURCE = 'https://notabene.courses/granty-ent/';
export const KZ_CHECKED = '2026-12-26';
// Checked against NotaBene's full-time, general-competition table. Secondary source,
// not independently verified against the official award list. Not paid-entry minimums.
export const KZ_2026: Record<string, { min: number; max: number }> = {
  'al-farabi-kazakh-national-university': { min: 74, max: 135 },
  'l-n-gumilyov-eurasian-national-university': { min: 90, max: 135 },
  'satbayev-university': { min: 80, max: 125 },
  'kazakh-british-technical-university': { min: 70, max: 128 },
  'narxoz-university': { min: 78, max: 128 },
  'astana-it-university': { min: 85, max: 128 },
  'suleyman-demirel-university': { min: 96, max: 135 },
  'almaty-management-university': { min: 100, max: 131 },
  'kazakh-german-university': { min: 89, max: 136 },
  'caspian-university': { min: 74, max: 126 },
  'turan-university': { min: 78, max: 128 },
  'international-information-technology-university': { min: 75, max: 127 },
  'abai-kazakh-national-pedagogical-university': { min: 75, max: 131 },
  's-seifullin-kazakh-agrotechnical-research-university': { min: 57, max: 122 },
  'e-a-buketov-karaganda-university': { min: 65, max: 130 },
  'abylkas-saginov-karaganda-technical-university': { min: 58, max: 124 },
  'd-serikbayev-east-kazakhstan-technical-university': { min: 56, max: 119 },
  'toraighyrov-university': { min: 50, max: 135 },
  'k-zhubanov-aktobe-regional-university': { min: 60, max: 135 },
  's-utebayev-atyrau-university-of-oil-and-gas': { min: 57, max: 88 },
  'sh-yessenov-caspian-university-of-technologies-and-engineering': { min: 55, max: 120 },
  'm-auezov-south-kazakhstan-university': { min: 59, max: 128 },
  'korkyt-ata-kyzylorda-university': { min: 59, max: 129 },
  'asfendiyarov-kazakh-national-medical-university': { min: 93, max: 125 },
  'astana-medical-university': { min: 105, max: 132 },
  'maqsut-narikbayev-university': { min: 120, max: 135 },
  'kozybayev-north-kazakhstan-university': { min: 59, max: 128 },
  'kazakh-national-agrarian-research-university': { min: 57, max: 94 },
};

export interface KzProfile {
  unt_score?: number; nuet_score?: number; needs_full_aid: boolean;
  annual_budget?: number; budget_currency?: 'USD' | 'KZT' | 'EUR';
}
export type KzResult = {
  classification: KzClass | null;
  grantClassification: KzClass | null;
  basis: 'paid' | 'grant' | 'nu' | null;
  grant: { min: number; max: number; year: 2026; source: string; verifiedOfficial: false } | null;
  paid: null; // The upload has no source-confirmed, program-specific paid minimums.
  eligibility?: 'passes' | 'fails' | 'missing-score';
};
export type KzSummary = {
  basis: 'paid' | 'grant' | 'nu' | null;
  classification: KzClass | null;
  some: number; all: number; total: number;
  nu: KzResult | null;
};
const validScore = (x: number | undefined, max: number): x is number =>
  x !== undefined && Number.isFinite(x) && Number.isInteger(x) && x >= 0 && x <= max;
const empty = (): KzResult => ({ classification: null, grantClassification: null, basis: null, grant: null, paid: null });

export function estimateKz(id: string, p: KzProfile, requirements: AdmissionRequirement[] = []): KzResult {
  if (id === 'nazarbayev-university') {
    const requirement = requirements.find(r => r.test_type === 'NUET');
    if (!requirement) return { ...empty(), basis: 'nu' };
    if (!validScore(p.nuet_score, 200)) return { ...empty(), basis: 'nu', eligibility: 'missing-score' };
    return { ...empty(), basis: 'nu', classification: 'Reach', eligibility: p.nuet_score >= requirement.minimum_score ? 'passes' : 'fails' };
  }
  const d = KZ_2026[id];
  if (!d) return empty();
  const grant: NonNullable<KzResult['grant']> = { ...d, year: 2026, source: KZ_SOURCE, verifiedOfficial: false };
  const basis = p.needs_full_aid ? 'grant' : 'paid';
  if (!validScore(p.unt_score, 140)) return { ...empty(), basis, grant };
  const grantClassification = p.unt_score < d.min ? 'Reach' : p.unt_score >= d.max ? 'Safety' : 'Match';
  return { ...empty(), basis, grant, grantClassification, classification: p.needs_full_aid ? grantClassification : null };
}

export function summarizeKz(p: KzProfile, ids: string[], nuRequirements: AdmissionRequirement[] = []): KzSummary {
  const list = ids.flatMap(id => KZ_2026[id] ? [KZ_2026[id]!] : []);
  const nu = ids.includes('nazarbayev-university') ? estimateKz('nazarbayev-university', p, nuRequirements) : null;
  if (!validScore(p.unt_score, 140)) return { basis: nu?.classification ? 'nu' : null, classification: nu?.classification ?? null, some: 0, all: 0, total: list.length, nu };
  const some = list.filter(d => p.unt_score! >= d.min).length;
  const all = list.filter(d => p.unt_score! >= d.max).length;
  const classification = !list.length || !p.needs_full_aid ? null : all >= list.length / 2 ? 'Safety' : some >= list.length / 2 ? 'Match' : 'Reach';
  return { basis: p.needs_full_aid ? 'grant' : 'paid', classification, some, all, total: list.length, nu };
}

export function explainKz(r: KzResult, lang: Lang): string {
  if (r.basis === 'nu') return translate(lang, r.eligibility === 'passes' ? 'kz.nuPass' : r.eligibility === 'fails' ? 'kz.nuFail' : 'kz.nuScore');
  if (!r.grant) return translate(lang, 'admissions.uncalculated');
  const parts = [translate(lang, 'kz.range', { min: r.grant.min, max: r.grant.max })];
  parts.push(translate(lang, r.grantClassification === 'Safety' ? 'kz.above' : r.grantClassification === 'Match' ? 'kz.within' : r.grantClassification === 'Reach' ? 'kz.below' : 'kz.enterUnt'));
  if (r.basis === 'paid') parts.push(translate(lang, 'kz.paidUnknown'));
  return parts.join(' ');
}
export function explainKzSummary(r: KzSummary, lang: Lang): string {
  if (r.basis === 'nu' && r.nu) return `${translate(lang, 'kz.onlyNu')} ${explainKz(r.nu, lang)}`;
  if (!r.basis) return translate(lang, 'kz.enterTests');
  return [r.basis === 'paid' ? translate(lang, 'kz.paidUnknown') : '', translate(lang, 'kz.summary', { some: r.some, all: r.all, total: r.total }), r.nu?.classification ? explainKz(r.nu, lang) : ''].filter(Boolean).join(' ');
}
