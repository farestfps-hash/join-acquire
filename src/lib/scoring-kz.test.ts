import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateKz, summarizeKz, KZ_2026, KZ_SOURCE, explainKz, explainKzSummary } from './scoring-kz';
import { UNIVERSITIES } from './universities';
import { countryProbabilities, estimateUniversityOdds } from './scoring';
import { scoringInputs, scoringUniversity } from './scoring-adapter';
import { scoreMatches } from './university-match-results';

const id = 'al-farabi-kazakh-national-university';
const profile = (unt: number, aid = true) => ({ unt_score: unt, needs_full_aid: aid });
const nu = UNIVERSITIES.find(u => u.id === 'nazarbayev-university')!;
const kz = UNIVERSITIES.filter(u => u.country === 'Kazakhstan');
test('all 28 historical ranges map to the catalogue and carry secondary-source provenance', () => {
  assert.equal(Object.keys(KZ_2026).length, 28);
  for (const [key, range] of Object.entries(KZ_2026)) {
    assert.ok(kz.some(u => u.id === key));
    assert.ok(range.min <= range.max);
    const r = estimateKz(key, profile(140));
    assert.equal(r.grant?.source, KZ_SOURCE);
    assert.equal(r.grant?.verifiedOfficial, false);
    assert.equal(r.grant?.year, 2026);
  }
});
for (const [score, classification] of [[73, 'Reach'], [74, 'Match'], [134, 'Match'], [135, 'Safety']] as const) {
  test(`KazNU grant comparison at ${score} is ${classification}, without percentages`, () => {
    const r = estimateKz(id, profile(score));
    assert.equal(r.classification, classification);
    assert.equal(r.grantClassification, classification);
    assert.equal(r.basis, 'grant');
    const inputs = scoringInputs({ profile: { unt_score: score, needs_full_aid: true }, ap_exams: [], olympiads_honors: [], extracurriculars: [] });
    const odds = estimateUniversityOdds(scoringUniversity(kz.find(u => u.id === id)!), inputs.profile, [], [], []);
    assert.equal(odds.probability, null);
  });
}
test('self-funded switch changes the main basis but retains separate grant comparison', () => {
  const r = estimateKz(id, profile(135, false));
  assert.equal(r.basis, 'paid');
  assert.equal(r.classification, null);
  assert.equal(r.grantClassification, 'Safety');
  assert.equal(r.paid, null);
});
test('unverified paid defaults never yield Safety, including agricultural uncertainty', () => {
  for (const key of Object.keys(KZ_2026)) {
    for (const score of [49, 50, 64, 65, 140]) assert.equal(estimateKz(key, profile(score, false)).classification, null);
  }
});
test('a full-aid switch is not evidence of affordability, regardless of budget or currency', () => {
  for (const budget_currency of ['USD', 'KZT', 'EUR'] as const) {
    for (const annual_budget of [0, 100, 10000000]) assert.equal(estimateKz(id, { ...profile(140, false), annual_budget, budget_currency }).paid, null);
  }
});
for (const score of [NaN, Infinity, -1, 140.1, 141, 73.5]) {
  test(`invalid UNT ${score} does not produce a comparison`, () => assert.equal(estimateKz(id, profile(score)).grantClassification, null));
}
test('missing UNT does not become zero; entered zero is below historical cutoffs', () => {
  assert.equal(estimateKz(id, { needs_full_aid: true }).grantClassification, null);
  assert.equal(estimateKz(id, profile(0)).grantClassification, 'Reach');
});
for (const [score, eligibility] of [[119, 'fails'], [120, 'passes'], [200, 'passes']] as const) {
  test(`NUET ${score} retains ${eligibility} and Reach, not a percentage`, () => {
    const r = estimateKz(nu.id, { nuet_score: score, needs_full_aid: true }, nu.admission_requirements);
    assert.equal(r.classification, 'Reach');
    assert.equal(r.eligibility, eligibility);
    assert.equal(r.basis, 'nu');
  });
}
test('NU needs a supplied verified threshold; SAT-only is not evaluated', () => {
  assert.equal(estimateKz(nu.id, { nuet_score: 140, needs_full_aid: false }).classification, null);
  assert.equal(estimateKz(nu.id, { needs_full_aid: false }, nu.admission_requirements).eligibility, 'missing-score');
  for (const nuet_score of [NaN, Infinity, 201, -1, 120.5]) assert.equal(estimateKz(nu.id, { nuet_score, needs_full_aid: false }, nu.admission_requirements).classification, null);
});
test('summary uses supplied catalogue subset and remains a comparison, not admission probability', () => {
  const r = summarizeKz(profile(135), [id]);
  assert.equal(r.total, 1); assert.equal(r.some, 1); assert.equal(r.all, 1); assert.equal(r.classification, 'Safety');
  const p = scoringInputs({ profile: { unt_score: 135, needs_full_aid: true }, ap_exams: [], olympiads_honors: [], extracurriculars: [] }).profile;
  assert.equal(countryProbabilities(kz.map(scoringUniversity), p, [], [], []).Kazakhstan.probability, null);
  assert.equal(summarizeKz(profile(135, false), [id]).classification, null);
  assert.equal(summarizeKz(profile(135), []).classification, null);
});
test('NU-only summary says it is only NU, and KIMEP is not falsely counted in grant coverage', () => {
  const r = summarizeKz({ nuet_score: 120, needs_full_aid: true }, kz.map(u => u.id), nu.admission_requirements);
  assert.equal(r.basis, 'nu'); assert.equal(r.total, 28); assert.equal(r.classification, 'Reach');
  assert.match(explainKzSummary(r, 'ru'), /только NU/);
  assert.equal(estimateKz('kimep-university', profile(140)).grant, null);
});
test('AI matches retain the same basis and independent grant classification as cards', () => {
  const uni = kz.find(u => u.id === id)!;
  const inputs = scoringInputs({ profile: { unt_score: 135, needs_full_aid: false }, ap_exams: [], olympiads_honors: [], extracurriculars: [] });
  const text = { reason: 'Compare', budget_fit: 'Check' };
  const result = scoreMatches([{ university: uni.name, country: 'Kazakhstan', probability: 95, classification: 'Safety', translations: { en: text, ru: text, kz: text } }], inputs)[0]!;
  assert.equal(result.probability, null); assert.equal(result.classification, null);
  assert.equal(result.kz?.basis, 'paid'); assert.equal(result.kz?.grantClassification, 'Safety');
});
test('explanations select saved canonical values locally in all three languages', () => {
  const r = estimateKz(id, profile(135, false));
  const texts = ['en', 'ru', 'kz'].map(lang => explainKz(r, lang as 'en' | 'ru' | 'kz'));
  assert.equal(new Set(texts).size, 3);
  for (const text of texts) { assert.ok(text.includes('135')); assert.ok(text.includes('74')); }
});
