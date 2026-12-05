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

import { skillText } from "../src/lib/i18n";
import { skillPrice } from "../src/lib/money";

test("skill text falls back to the original when no English version", () => {
  const s = { title: "小红书文案", summary: "生成标题", description: "详情", titleEn: "RedNote copy", summaryEn: null, descriptionEn: "" };
  assert.deepEqual(skillText(s, "en"), { title: "RedNote copy", summary: "生成标题", description: "详情" });
  assert.deepEqual(skillText(s, "zh"), { title: "小红书文案", summary: "生成标题", description: "详情" });
});

test("USD price is used only in English, for CNY skills that set one", () => {
  const cny = { priceCents: 2900, currency: "CNY" as const, priceUsdCents: 499 };
  assert.deepEqual(skillPrice(cny, "en"), { cents: 499, currency: "USD" });
  assert.deepEqual(skillPrice(cny, "zh"), { cents: 2900, currency: "CNY" });
  assert.deepEqual(skillPrice({ ...cny, priceUsdCents: null }, "en"), { cents: 2900, currency: "CNY" });
  assert.deepEqual(skillPrice({ ...cny, priceCents: 0 }, "en"), { cents: 0, currency: "CNY" });
});

test("Chinese UI prefers the Chinese translation of an English skill", () => {
  const s = { title: "Frontend Design", summary: "Build UIs", titleZh: "前端设计", summaryZh: null };
  assert.equal(skillText(s, "zh").title, "前端设计");
  assert.equal(skillText(s, "zh").summary, "Build UIs");
  assert.equal(skillText(s, "en").title, "Frontend Design");
});
