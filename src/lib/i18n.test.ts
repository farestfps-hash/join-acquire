import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, readLanguage, en, ru, kz, SUPPORTED_LANGUAGES } from "./i18n";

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