import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, readLanguage, readUrlLanguage, resolveLangPath, en, ru, kz, SUPPORTED_LANGUAGES } from "./i18n";
import { UNIVERSITIES } from "./universities";
import { UNIVERSITY_EN, localizeUniversity } from "./universities.en";
import { UNIVERSITY_KZ } from "./universities.kz";

test("first visit uses English", () => {
  assert.equal(DEFAULT_LANGUAGE, "en");
  assert.equal(readLanguage(null), "en");
});
test("language selection uses app_language", () => {
  assert.equal(LANGUAGE_STORAGE_KEY, "app_language");
});
test("saved Russian selection is restored", () => {
  assert.equal(readLanguage("ru"), "ru");
  assert.equal(readLanguage("en"), "en");
  assert.equal(readLanguage("unexpected"), "en");
});

test("all future interface keys require EN, RU and KZ versions", () => {
  assert.deepEqual(SUPPORTED_LANGUAGES, ["en", "ru", "kz"]);
  for (const dictionary of [ru, kz]) {
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(en).sort());
    assert.ok(Object.values(dictionary).every((value) => value.trim().length > 0));
  }
});

test("saved Kazakh language is restored, including standard kk code", () => {
  assert.equal(readLanguage("kz"), "kz");
  assert.equal(readLanguage("kk"), "kz");
});

test("language path aliases and ?lang query parameters resolve cleanly", () => {
  assert.deepEqual(resolveLangPath("/universities/kz"), { to: "/universities", lang: "kz" });
  assert.deepEqual(resolveLangPath("/universities/kk/"), { to: "/universities", lang: "kz" });
  assert.deepEqual(resolveLangPath("/universities/ru"), { to: "/universities", lang: "ru" });
  assert.deepEqual(resolveLangPath("/universities/en"), { to: "/universities", lang: "en" });
  assert.deepEqual(resolveLangPath("/kz"), { to: "/", lang: "kz" });
  assert.deepEqual(resolveLangPath("/roadmap/kz"), { to: "/roadmap", lang: "kz" });
  assert.equal(resolveLangPath("/unknown/kz"), null);
  assert.equal(readUrlLanguage("?lang=kz"), "kz");
  assert.equal(readUrlLanguage("?country=USA&lang=kk"), "kz");
  assert.equal(readUrlLanguage("?lang=ru"), "ru");
  assert.equal(readUrlLanguage("?lang=en"), "en");
  assert.equal(readUrlLanguage("?lang=invalid"), null);
  assert.equal(readUrlLanguage(""), null);
});

test("all 172 universities have complete Kazakh and English static translations without altering canonical fields", () => {
  assert.equal(UNIVERSITIES.length, 172);
  assert.deepEqual(Object.keys(UNIVERSITY_KZ).sort(), Object.keys(UNIVERSITY_EN).sort());
  assert.ok(Object.values(UNIVERSITY_KZ).every((value) => value.trim().length > 0));

  const cyr = /[А-Яа-яЁё]/;
  const fields = ["city", "gpa", "sat", "act", "ap", "unt", "nuet", "english", "aid", "tuition", "overview", "strategy"] as const;
  for (const uni of UNIVERSITIES) {
    const kzUni = localizeUniversity(uni, "kz");
    const enUni = localizeUniversity(uni, "en");
    assert.equal(kzUni.id, uni.id);
    assert.equal(kzUni.name, uni.name);
    assert.equal(kzUni.country, uni.country);
    assert.equal(kzUni.qs, uni.qs);
    assert.deepEqual(kzUni.deadlines.map((d) => d.date), uni.deadlines.map((d) => d.date));

    for (const f of fields) {
      const raw = uni[f];
      if (raw && cyr.test(raw)) {
        assert.ok(UNIVERSITY_KZ[raw], `Missing KZ translation for ${uni.id}.${f}: ${raw}`);
        assert.ok(UNIVERSITY_EN[raw], `Missing EN translation for ${uni.id}.${f}: ${raw}`);
        assert.equal(kzUni[f], UNIVERSITY_KZ[raw]);
        assert.equal(enUni[f], UNIVERSITY_EN[raw]);
      }
    }
    for (const d of uni.deadlines) {
      if (cyr.test(d.label)) {
        assert.ok(UNIVERSITY_KZ[d.label], `Missing KZ deadline label for ${uni.id}: ${d.label}`);
      }
    }
  }
});