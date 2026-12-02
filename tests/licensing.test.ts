import assert from "node:assert/strict";
import { test } from "node:test";
import { checkListing } from "../src/lib/licensing";
import { splitAmount } from "../src/lib/money";

const mit = { spdxId: "MIT", allowsCommercial: true, requiresAttribution: true, isCopyleft: false };
const gpl = { spdxId: "GPL-3.0-only", allowsCommercial: true, requiresAttribution: true, isCopyleft: true };
const none = { spdxId: "NOASSERTION", allowsCommercial: false, requiresAttribution: true, isCopyleft: false };

test("开源 Skill：MIT + 署名 + 免费 可以上架", () => {
  assert.deepEqual(checkListing({ source: "OPEN_SOURCE", priceCents: 0, license: mit, hasAttribution: true }), { ok: true });
});

test("开源 Skill 不能收费、不能缺署名", () => {
  assert.equal(checkListing({ source: "OPEN_SOURCE", priceCents: 100, license: mit, hasAttribution: true }).ok, false);
  assert.equal(checkListing({ source: "OPEN_SOURCE", priceCents: 0, license: mit, hasAttribution: false }).ok, false);
});

test("GPL 与无许可证不上架", () => {
  assert.equal(checkListing({ source: "OPEN_SOURCE", priceCents: 0, license: gpl, hasAttribution: true }).ok, false);
  assert.equal(checkListing({ source: "OPEN_SOURCE", priceCents: 0, license: none, hasAttribution: true }).ok, false);
});

test("抽成拆分：平台向下取整，余数归卖家", () => {
  assert.deepEqual(splitAmount(2900, 2000), { platformFeeCents: 580, sellerAmountCents: 2320 });
  assert.deepEqual(splitAmount(999, 1500), { platformFeeCents: 149, sellerAmountCents: 850 });
  assert.deepEqual(splitAmount(2900, 0), { platformFeeCents: 0, sellerAmountCents: 2900 });
});
