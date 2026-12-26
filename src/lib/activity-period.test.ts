import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseActivityPeriod } from './activity-period';
import { scoringInputs, calculateScores } from './scoring-adapter';

for (const period of ['12/2024–01/2025', '2024-12 – 2025-01', '2024-12-2025-01', 'December 2024–January 2025', 'декабрь 2024 — январь 2025', 'желтоқсан 2024–қаңтар 2025', '01/2025–02/2025']) {
  test(`${period} counts as one month, not one year`, () => {
    assert.equal(parseActivityPeriod(period, 2026, 12), 1 / 12);
  });
}
test('different start and end months distinguish durations within the same year range', () => {
  assert.equal(parseActivityPeriod('01/2024–02/2025', 2026, 12), 13 / 12);
  assert.equal(parseActivityPeriod('12/2024–01/2025', 2026, 12), 1 / 12);
  assert.equal(parseActivityPeriod('01/2024–01/2025', 2026, 12), 1);
});
test('single or identical months count as one month', () => {
  assert.equal(parseActivityPeriod('01/2025', 2026, 12), 1 / 12);
  assert.equal(parseActivityPeriod('01/2025–01/2025', 2026, 12), 1 / 12);
});
test('ongoing month periods use the current month', () => {
  for (const end of ['present', 'по настоящее время', 'қазіргі уақытқа дейін']) {
    assert.equal(parseActivityPeriod(`2025-12 – ${end}`, 2026, 2), 2 / 12);
  }
});
test('invalid, reversed, mixed-precision and future months require correction', () => {
  for (const period of ['00/2025–01/2025', '13/2025–01/2026', '02/2025–01/2025', '2025-12 – 2026-03', '2025-13', '01/2025–2026', '2025–01/2026', 'unknown 2025–January 2026']) {
    assert.equal(parseActivityPeriod(period, 2026, 2), null, period);
  }
});
test('saved month periods feed fractional years into scoring without rewriting records', () => {
  const bundle = { profile: {}, ap_exams: [], olympiads_honors: [], extracurriculars: [{ title: 'Club', role: 'Founder', hours_per_week: 5, years_active: '12/2024–01/2025' }] };
  assert.equal(scoringInputs(bundle).ecs[0]?.years_active, 1 / 12);
  const long = { ...bundle, extracurriculars: [{ ...bundle.extracurriculars[0], years_active: '01/2024–02/2025' }] };
  assert.ok(calculateScores(long).breakdown.ecs > calculateScores(bundle).breakdown.ecs);
  assert.equal(bundle.extracurriculars[0]?.years_active, '12/2024–01/2025');
});