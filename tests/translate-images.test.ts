import assert from "node:assert/strict";
import { test } from "node:test";
import { sniffImage } from "../src/lib/images";
import { maskName } from "../src/lib/reviews";
import { needsTranslation, parseTranslations } from "../src/lib/translate";

test("only English text needs translation", () => {
  assert.equal(needsTranslation("Frontend Design"), true);
  assert.equal(needsTranslation("中英互译润色"), false);
});

test("parses model output, ignoring unknown ids and non-Chinese results", () => {
  const items = [
    { id: "a", title: "Code Reviewer", summary: "Review PRs" },
    { id: "b", title: "SEO Audit", summary: "Audit sites" },
  ];
  const raw = '```json\n{"items":[{"id":"a","titleZh":"代码审查","summaryZh":"审查 PR"},{"id":"b","titleZh":"SEO Audit","summaryZh":"Audit"},{"id":"x","titleZh":"注入","summaryZh":"注入"}]}\n```';
  assert.deepEqual(parseTranslations(raw, items), [{ id: "a", titleZh: "代码审查", summaryZh: "审查 PR" }]);
  assert.deepEqual(parseTranslations("not json", items), []);
});

test("recognises images by their bytes, not file names", () => {
  const png = new Uint8Array(33);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  new DataView(png.buffer).setUint32(16, 1200);
  new DataView(png.buffer).setUint32(20, 630);
  assert.deepEqual(sniffImage(png), { mime: "image/png", width: 1200, height: 630 });
  assert.equal(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>")), null);
});

test("reviewer names are partly hidden", () => {
  assert.equal(maskName("zhangsan"), "zh***");
  assert.equal(maskName("Jo"), "J*");
  assert.equal(maskName("游客"), null);
  assert.equal(maskName(null), null);
});
