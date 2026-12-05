import assert from "node:assert/strict";
import { test } from "node:test";
import { apiErrorMessage, categoryDescription, categoryName, DICTS, localeFromAcceptLanguage } from "../src/lib/i18n";

test("picks language from Accept-Language", () => {
  assert.equal(localeFromAcceptLanguage(null), "zh");
  assert.equal(localeFromAcceptLanguage("en-US,en;q=0.9"), "en");
  assert.equal(localeFromAcceptLanguage("zh-CN,zh;q=0.9,en;q=0.8"), "zh");
  assert.equal(localeFromAcceptLanguage("en;q=0.5,zh-TW;q=0.8"), "zh");
  assert.equal(localeFromAcceptLanguage("fr-FR,en;q=0.7"), "en");
  assert.equal(localeFromAcceptLanguage("ja"), "zh");
});

test("both dictionaries have the same keys", () => {
  assert.deepEqual(Object.keys(DICTS.en).sort(), Object.keys(DICTS.zh).sort());
});

test("category names and descriptions follow the locale", () => {
  const c = { slug: "development", nameZh: "编程开发", nameEn: "Development", description: "写代码" };
  assert.equal(categoryName(c, "en"), "Development");
  assert.equal(categoryName(c, "zh"), "编程开发");
  assert.match(categoryDescription(c, "en")!, /Coding/);
  assert.equal(categoryDescription(c, "zh"), "写代码");
  assert.equal(categoryDescription({ ...c, slug: "new-one" }, "en"), "写代码");
});

test("API errors: Chinese passes server text through, English maps by status", () => {
  assert.equal(apiErrorMessage("zh", 401, "邮箱或密码不正确"), "邮箱或密码不正确");
  assert.equal(apiErrorMessage("en", 401, "邮箱或密码不正确"), "Incorrect email or password.");
  assert.equal(apiErrorMessage("en", 599), DICTS.en.genericError);
});
