import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeQuery, parseQuery, splitPhrases, termPattern, withSpellingFixes } from "../src/lib/search-query";

const words = (q: string) => parseQuery(q).map((t) => t.text);
const matches = (word: string, text: string) => new RegExp(termPattern(word), "i").test(text);

test("splits mixed Chinese/English queries without needing spaces", () => {
  assert.deepEqual(words("帮我做小红书SEO文案").filter((w) => w !== "做"), ["小红书", "seo", "文案"]);
  assert.deepEqual(words("代码审查工具"), ["代码审查"]);
  assert.deepEqual(words("PDF  表格"), ["pdf", "表格"]);
});

test("synonyms work in both directions", () => {
  assert.ok(parseQuery("代码审查")[0].synonyms.includes("code review"));
  assert.ok(parseQuery("Code Review")[0].synonyms.includes("代码审查"));
  assert.ok(parseQuery("ppt")[0].synonyms.includes("幻灯片"));
  assert.deepEqual(parseQuery("kubernetes")[0].synonyms, []);
});

test("English phrases only match whole words", () => {
  assert.deepEqual(words("latest build"), ["latest", "build"]); // 不能拆出 test / ui
});

test("ignores filler words unless nothing else is left", () => {
  assert.deepEqual(words("a skill for pdf"), ["pdf"]);
  assert.deepEqual(words("skill"), ["skill"]);
  assert.deepEqual(words("   "), []);
  assert.deepEqual(words("+++"), ["+++"]);
});

test("normalizes full-width letters and caps length", () => {
  assert.equal(normalizeQuery(" ＰＤＦ  转换 "), "pdf 转换");
  assert.equal(normalizeQuery("a".repeat(500)).length, 100);
  assert.ok(words("数 据 图 表 文 档 a1 b2 c3 d4 e5 f6 g7").length <= 8);
});

test("short words respect boundaries, long and Chinese words match anywhere", () => {
  assert.ok(!matches("ui", "build pipeline"));
  assert.ok(matches("ui", "做UI设计"));
  assert.ok(matches("api", "REST APIs"));
  assert.ok(!matches("seo", "museo"));
  assert.ok(matches("script", "TypeScript"));
  assert.ok(matches("数据", "大数据分析"));
  assert.ok(matches("c++", "Modern C++ (17)"));
});

test("fixes one-letter typos against the synonym dictionary", () => {
  const fix = (q: string) => withSpellingFixes(parseQuery(q))[0].synonyms;
  for (const typo of ["desgin", "desig", "dessign", "desigm"]) assert.ok(fix(typo).includes("设计"), typo);
  assert.deepEqual(fix("kubernetes"), []);
  assert.deepEqual(fix("dseg"), []); // 太短，不猜
});

test("splits known phrases into words for the loose pass", () => {
  const split = (q: string) => splitPhrases(parseQuery(q)).map((t) => t.text);
  assert.deepEqual(split("数据分析"), ["数据", "分析"]);
  assert.deepEqual(split("code review"), ["code", "review"]);
  assert.deepEqual(split("小红书"), ["小红书"]);
  assert.ok(splitPhrases(parseQuery("数据分析"))[1].synonyms.includes("analysis"));
});
