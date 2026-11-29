import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluationLanguageInstruction, localizeEvaluation, type StoredEvaluation } from "./evaluation-language";

test("English selection explicitly requests English AI evaluation text", () => {
  assert.match(evaluationLanguageInstruction("en"), /selected language is English \(en\)/);
});

test("saved evaluation switches EN, RU and KZ text without changing scores", () => {
  const evaluation: StoredEvaluation = {
    holistic_score: 89,
    summary: "Сильный профиль",
    countries: [{ country: "USA", probability: 42, classification: "Reach", comment: "Нужно эссе" }],
    strengths: ["Олимпиады"],
    gaps: ["Эссе"],
    missing_items: ["SAT"],
    translations: {
      en: {
        summary: "Strong academic foundation",
        country_comments: { USA: "Focus on the essay" },
        strengths: ["Olympiads"],
        gaps: ["Essay"],
        missing_items: ["SAT"],
      },
      ru: {
        summary: "Сильная академическая база",
        country_comments: { USA: "Усильте эссе" },
        strengths: ["Олимпиады"],
        gaps: ["Эссе"],
        missing_items: ["SAT"],
      },
      kz: {
        summary: "Мықты академиялық база",
        country_comments: { USA: "Эссені күшейтіңіз" },
        strengths: ["Олимпиадалар"],
        gaps: ["Эссе"],
        missing_items: ["SAT"],
      },
    },
  };

  const english = localizeEvaluation(evaluation, "en");
  assert.equal(english.summary, "Strong academic foundation");
  assert.equal(english.countries[0]?.comment, "Focus on the essay");
  assert.deepEqual(english.strengths, ["Olympiads"]);
  assert.equal(english.countries[0]?.probability, 42);
  assert.equal(localizeEvaluation(evaluation, "ru").summary, "Сильная академическая база");
  assert.equal(localizeEvaluation(evaluation, "kz").summary, "Мықты академиялық база");
});

test("legacy evaluations remain readable before they are regenerated", () => {
  const legacy: StoredEvaluation = {
    holistic_score: 70,
    summary: "Старая оценка",
    countries: [],
    strengths: ["Сильная сторона"],
    gaps: [],
    missing_items: [],
    translations: {},
  };
  const localized = localizeEvaluation(legacy, "en");
  assert.equal(localized.summary, "Старая оценка");
  assert.deepEqual(localized.strengths, ["Сильная сторона"]);
  assert.equal(localized.hasSavedTranslation, false);
});
