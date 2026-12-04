import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, unzipSync, zipSync } from "fflate";
import { bumpPatch, parseFrontmatter, readSkillPackage, slugify } from "../src/lib/skill-package";

const md = `---
name: xhs-copywriter
description: >
  按小红书风格生成标题、
  正文和标签
---

# 正文
`;

test("解析 SKILL.md 头部的 name 和多行 description", () => {
  assert.deepEqual(parseFrontmatter(md), { name: "xhs-copywriter", description: "按小红书风格生成标题、 正文和标签" });
  assert.deepEqual(parseFrontmatter('---\nname: "a"\ndescription: b\n---'), { name: "a", description: "b" });
  assert.deepEqual(parseFrontmatter("# 没有头部"), {});
});

test("只传 SKILL.md 时打包成 <name>/SKILL.md", () => {
  const pkg = readSkillPackage(strToU8(md), "SKILL.md");
  assert.equal(pkg.name, "xhs-copywriter");
  assert.deepEqual(Object.keys(unzipSync(pkg.zip)), ["xhs-copywriter/SKILL.md"]);
  assert.match(pkg.sha256, /^[0-9a-f]{64}$/);
});

test("zip：去掉 __MACOSX 和 .DS_Store，保留其他文件", () => {
  const zip = zipSync({
    "my-skill/SKILL.md": strToU8(md),
    "my-skill/scripts/run.py": strToU8("print(1)"),
    "my-skill/.DS_Store": strToU8("x"),
    "__MACOSX/my-skill/._SKILL.md": strToU8("x"),
  });
  const pkg = readSkillPackage(zip, "my-skill.zip");
  assert.deepEqual(Object.keys(unzipSync(pkg.zip)).sort(), ["my-skill/SKILL.md", "my-skill/scripts/run.py"]);
});

test("zip 里没有或有多个 SKILL.md 时报错", () => {
  assert.throws(() => readSkillPackage(zipSync({ "a.txt": strToU8("x") }), "a.zip"), /没有找到 SKILL\.md/);
  const two = zipSync({ "a/SKILL.md": strToU8(md), "b/SKILL.md": strToU8(md) });
  assert.throws(() => readSkillPackage(two, "x.zip"), /多个 SKILL\.md/);
  assert.throws(() => readSkillPackage(strToU8("x"), "x.pdf"), /请上传/);
});

test("slugify / bumpPatch", () => {
  assert.equal(slugify("XHS Copywriter v2!"), "xhs-copywriter-v2");
  assert.equal(slugify("小红书"), "");
  assert.equal(bumpPatch("1.2.3"), "1.2.4");
  assert.equal(bumpPatch(undefined), "1.0.0");
});
