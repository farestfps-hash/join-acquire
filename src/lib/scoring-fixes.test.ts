import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseActivityPeriod } from './activity-period';
import { chatHistory } from './chat-history';
import { UNIVERSITIES } from './universities';
import { estimateUniversityOdds } from './scoring';
import { scoringInputs, calculateScores, scoringUniversity } from './scoring-adapter';
import { scoreMatches } from './university-match-results';
import { readFileSync } from 'node:fs';
import { estimateOdds } from './match';

for (const period of ['', '   ', null, undefined]) {
  test(`unfinished activity period ${String(period)} does not block or contribute to scoring`, () => {
    const valid = { title: 'Club', role: 'Founder', years_active: '2023–2025', hours_per_week: 5 };
    const bundle = { profile: { gpa_unweighted: 3.6, sat_score: 1400 }, ap_exams: [], olympiads_honors: [], extracurriculars: [valid] };
    const withDraft = { ...bundle, extracurriculars: [valid, { title: 'Draft', role: 'Founder', hours_per_week: 20, years_active: period }] };
    assert.deepEqual(scoringInputs(withDraft), scoringInputs(bundle));
    assert.deepEqual(calculateScores(withDraft), calculateScores(bundle));
    const uni = UNIVERSITIES.find(u => u.country === 'USA')!;
    assert.deepEqual(estimateOdds(uni, bundle.profile, [], [], withDraft.extracurriculars), estimateOdds(uni, bundle.profile, [], [], bundle.extracurriculars));
    const text = { reason: 'Compare', budget_fit: 'Check' };
    const matches = [{ university: uni.name, country: uni.country, probability: 50, classification: 'Match' as const, translations: { en: text, ru: text, kz: text } }];
    assert.deepEqual(scoreMatches(matches, scoringInputs(withDraft)), scoreMatches(matches, scoringInputs(bundle)));
    assert.equal(withDraft.extracurriculars[1]?.years_active, period);
  });
}
test('legacy explicit year durations are counted, not discarded', () => {
  assert.equal(parseActivityPeriod('2 years'), 2);
  assert.equal(parseActivityPeriod('1 year'), 1);
  assert.equal(parseActivityPeriod('0 years'), null);
  assert.equal(scoringInputs({ profile: {}, ap_exams: [], olympiads_honors: [], extracurriculars: [{ years_active: '2 years' }] }).ecs[0]?.years_active, 2);
});
test('nonempty invalid periods still require correction rather than silently disappearing', () => {
  for (const years_active of ['unknown', '2025–2023']) {
    assert.throws(() => calculateScores({ profile: {}, ap_exams: [], olympiads_honors: [], extracurriculars: [{ years_active }] }), /Invalid activity period/);
  }
});

for (const period of ['2023–2025', '2023-2025', '2023 — 2025']) {
  test(`period ${period} is two years`, () => assert.equal(parseActivityPeriod(period, 2026), 2));
}
for (const period of ['2023–present', '2023 – по настоящее время']) {
  test(`ongoing period ${period} uses the current year`, () => assert.equal(parseActivityPeriod(period, 2026), 3));
}
for (const period of ['2025', '2025–2025']) {
  test(`period ${period} is one year`, () => assert.equal(parseActivityPeriod(period, 2026), 1));
}
for (const period of ['unknown', '2025–2023', '', '2023–2099']) {
  test(`invalid period ${period} is not zero`, () => assert.equal(parseActivityPeriod(period, 2026), null));
}
test('saved activity ranges recalculate without rewriting records', () => {
  const bundle = { profile: {}, ap_exams: [], olympiads_honors: [], extracurriculars: [{ title: 'Club', role: 'Founder', years_active: '2023–2025', hours_per_week: 5 }] };
  assert.equal(scoringInputs(bundle).ecs[0]?.years_active, 2);
  assert.ok(calculateScores(bundle).breakdown.ecs > calculateScores({ ...bundle, extracurriculars: [{ ...bundle.extracurriculars[0], years_active: '2025' }] }).breakdown.ecs);
  assert.throws(() => scoringInputs({ ...bundle, extracurriculars: [{ years_active: '2025–2023' }] }), /Invalid activity period/);
});
test('long chat is bounded and starts with a user without mutating visible history', () => {
  const messages = [{ role: 'assistant' as const, content: 'Greeting' }, ...Array.from({ length: 50 }, (_, i) => ({ role: i % 2 ? 'assistant' as const : 'user' as const, content: String(i) })), { role: 'user' as const, content: 'Latest' }];
  const sent = chatHistory(messages);
  assert.ok(sent.length <= 20);
  assert.equal(sent[0]?.role, 'user');
  assert.equal(sent.at(-1)?.content, 'Latest');
  assert.equal(messages.length, 52);
});
test('chat can send again after an error bubble', () => {
  const sent = chatHistory([{ role: 'user', content: 'Question' }, { role: 'assistant', content: 'Error' }, { role: 'user', content: 'Try again' }]);
  assert.equal(sent.at(-1)?.content, 'Try again');
});
test('each chat request retains server-owned system instruction and profile context', () => {
  const source = readFileSync(new URL('./ai.functions.ts', import.meta.url), 'utf8');
  const chat = source.slice(source.indexOf('export const studymaxChat'), source.indexOf('export const matchUniversities'));
  assert.match(chat, /middleware\(\[requireSupabaseAuth\]\)/);
  assert.match(chat, /loadBundle\(supabase, userId\)/);
  assert.match(chat, /role: "system"/);
  assert.match(chat, /bundleText\(bundle\)/);
  assert.match(chat, /max\(20\)/);
  assert.match(chat, /chatHistory\(data.messages\)/);
});
test('NU keeps threshold eligibility with conservative Reach and never a probability', () => {
  const uni = UNIVERSITIES.find(u => u.id === 'nazarbayev-university')!;
  const profile = scoringInputs({ profile: { nuet_score: 120 }, ap_exams: [], olympiads_honors: [], extracurriculars: [] }).profile;
  const passes = estimateUniversityOdds(scoringUniversity(uni), profile, [], [], []);
  assert.equal(passes.eligibility, 'passes');
  assert.equal(passes.probability, null);
  assert.equal(passes.classification, 'Reach');
  assert.equal(estimateUniversityOdds(scoringUniversity(uni), { ...profile, nuet_score: 119 }, [], [], []).eligibility, 'fails');
  const { nuet_score, ...withoutScore } = profile;
  assert.equal(estimateUniversityOdds(scoringUniversity(uni), withoutScore, [], [], []).eligibility, 'missing-score');
});
test('unverified Kazakhstan university is retained in AI matches with no invented score', () => {
  const uni = UNIVERSITIES.find(u => u.country === 'Kazakhstan' && !u.admission_requirements?.length)!;
  const text = { reason: 'Compare', budget_fit: 'Check' };
  const matches = scoreMatches([{ university: uni.name, country: 'Kazakhstan', probability: 95, classification: 'Safety', translations: { en: text, ru: text, kz: text } }], scoringInputs({ profile: {}, ap_exams: [], olympiads_honors: [], extracurriculars: [] }));
  assert.equal(matches.length, 1);
  assert.equal(matches[0]?.probability, null);
  assert.equal(matches[0]?.classification, null);
});
test('program-specific minimums are not collapsed into one KIMEP threshold', () => {
  const uni = UNIVERSITIES.find(u => u.id === 'kimep-university')!;
  assert.deepEqual(uni.admission_requirements?.map(r => r.minimum_score), [50, 75]);
  assert.equal(estimateUniversityOdds(scoringUniversity(uni), scoringInputs({ profile: { unt_score: 60 }, ap_exams: [], olympiads_honors: [], extracurriculars: [] }).profile, [], [], []).eligibility, 'multiple');
});