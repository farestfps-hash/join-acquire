import { test } from "node:test";
import assert from "node:assert/strict";
import { localizeStep, localizeMatches, roadmapSchema, type RoadmapStep, type UniversityMatches } from "./guidance-language";

test("roadmap switches saved EN/RU/KZ text without changing dates, categories or priority", () => {
  const step: RoadmapStep = {
    title: "План",
    due_date: "2026-12-15",
    category: "tests",
    priority: "high",
    translations: {
      en: { title: "Prepare SAT", description: "Complete a practice test" },
      ru: { title: "Подготовка SAT", description: "Пройдите пробный тест" },
      kz: { title: "SAT дайындығы", description: "Сынақ тестін тапсырыңыз" },
    },
  };
  for (const lang of ["en", "ru", "kz"] as const) {
    const result = localizeStep(step, lang);
    assert.equal(result.title, step.translations?.[lang].title);
    assert.equal(result.description, step.translations?.[lang].description);
    assert.equal(result.due_date, "2026-12-15");
    assert.equal(result.category, "tests");
    assert.equal(result.priority, "high");
  }
  assert.equal(step.title, "План");
});

test("legacy plans remain unchanged until explicitly regenerated", () => {
  const step = { title: "Старый план", due_date: "2026-12-01" };
  assert.deepEqual(localizeStep(step, "en"), step);
});

test("new roadmap responses cannot omit Kazakh translations", () => {
  const step = {
    due_date: "2026-12-15", category: "tests", priority: "high",
    translations: { en: { title: "SAT", description: "Prepare" }, ru: { title: "SAT", description: "Подготовка" } },
  };
  assert.equal(roadmapSchema.safeParse({ steps: Array.from({ length: 8 }, () => step) }).success, false);
});

test("university guidance switches languages without changing admission estimates", () => {
  const result: UniversityMatches = {
    advice: { en: "Compare", ru: "Сравните", kz: "Салыстырыңыз" },
    matches: [{ university: "MIT", country: "USA", probability: 12, classification: "Reach", translations: {
      en: { reason: "Research", budget_fit: "Check aid" },
      ru: { reason: "Исследования", budget_fit: "Проверьте помощь" },
      kz: { reason: "Зерттеулер", budget_fit: "Көмекті тексеріңіз" },
    } }],
  };
  for (const lang of ["en", "ru", "kz"] as const) {
    const localized = localizeMatches(result, lang);
    assert.equal(localized.advice, result.advice[lang]);
    assert.equal(localized.matches[0]?.reason, result.matches[0]?.translations[lang].reason);
    assert.equal(localized.matches[0]?.probability, 12);
    assert.equal(localized.matches[0]?.classification, "Reach");
    assert.equal(localized.matches[0]?.country, "USA");
  }
});