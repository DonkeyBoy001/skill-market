import assert from "node:assert/strict";
import { test } from "node:test";
import { classifySkill } from "../src/lib/crawler/classify";
import { detectLicenseFromText, extractCopyright, isDenied, normalizeLicenseName } from "../src/lib/crawler/license";
import { makeSlug } from "../src/lib/crawler/run";
import { humanizeName, parseSkillMd, truncate } from "../src/lib/crawler/skillmd";

test("解析 SKILL.md：单行、引号、多行块", () => {
  const a = parseSkillMd(`---\nname: mcp-builder\ndescription: "Guide for building MCP servers: tools, evals"\nlicense: Apache-2.0\n---\n\n# Body\ntext`);
  assert.equal(a.name, "mcp-builder");
  assert.equal(a.description, "Guide for building MCP servers: tools, evals");
  assert.equal(a.license, "Apache-2.0");
  assert.equal(a.body, "# Body\ntext");

  const b = parseSkillMd(`---\r\nname: x\r\ndescription: >\r\n  line one\r\n  line two\r\n---\r\nbody`);
  assert.equal(b.description, "line one line two");
  assert.equal(b.body, "body");

  const c = parseSkillMd("# 没有 frontmatter");
  assert.equal(c.name, undefined);
});

test("协议识别：宽松协议收，GPL/专有不收", () => {
  assert.equal(normalizeLicenseName("Apache 2.0"), "Apache-2.0");
  assert.equal(normalizeLicenseName("MIT License"), "MIT");
  assert.equal(normalizeLicenseName("Proprietary. LICENSE.txt has complete terms"), null);
  assert.equal(detectLicenseFromText("Apache License\n  Version 2.0, January 2004"), "Apache-2.0"); // 换行排版也要能认
});

test("协议全文识别", () => {
  const mit = `MIT License\n\nCopyright (c) 2025 Jane Doe\n\nPermission is hereby granted, free of charge, to any person...\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY`;
  assert.equal(detectLicenseFromText(mit), "MIT");
  assert.equal(extractCopyright(mit), "Copyright (c) 2025 Jane Doe");
  assert.equal(detectLicenseFromText("Apache License, Version 2.0"), "Apache-2.0");
  assert.equal(detectLicenseFromText("GNU GENERAL PUBLIC LICENSE Version 3"), null);
  assert.equal(detectLicenseFromText("© Anthropic. All rights reserved. Source-available."), null);
});

test("anthropics/skills 文档类 Skill 在黑名单里", () => {
  assert.ok(isDenied("anthropics/skills", "skills/docx"));
  assert.ok(isDenied("Anthropics/Skills", "skills/pdf"));
  assert.equal(isDenied("anthropics/skills", "skills/mcp-builder"), null);
  assert.equal(isDenied("anthropics/skills", "skills/pdfx"), null);
});

test("自动分类", () => {
  assert.equal(classifySkill({ name: "seo-audit", description: "Audit a landing page for SEO and social media growth" }), "marketing");
  assert.equal(classifySkill({ name: "pdf-forms", description: "Fill PDF forms and extract tables from Excel spreadsheets" }), "documents");
  assert.equal(classifySkill({ name: "code-review", description: "Review pull requests and find bugs in TypeScript code" }), "development");
  assert.equal(classifySkill({ name: "csv-insights", description: "Analyze CSV datasets and produce charts and statistics" }), "data");
  assert.equal(classifySkill({ name: "blog-writer", description: "Write blog articles and proofread grammar and tone" }), "writing");
  assert.equal(classifySkill({ name: "guide", description: "Build a guide for things" }), "development"); // "ui" 不应命中 "build"/"guide"
  assert.equal(classifySkill({ name: "小红书文案", description: "生成小红书营销推广文案" }), "marketing");
  assert.equal(classifySkill({ name: "x", description: "nothing matches here at all" }), "development");
});

test("slug 与标题", () => {
  const repo = { owner: { login: "Anthropics" }, name: "skills" };
  assert.equal(makeSlug(repo, "skills/mcp-builder", false), "anthropics-skills-mcp-builder");
  assert.equal(makeSlug(repo, "", false), "anthropics-skills");
  assert.match(makeSlug(repo, "a/mcp-builder", true), /^anthropics-skills-mcp-builder-[0-9a-f]{6}$/);
  assert.equal(humanizeName("mcp-builder"), "Mcp Builder");
  assert.equal(humanizeName("小红书 文案"), "小红书 文案");
  assert.equal(truncate("a ".repeat(200), 20).length <= 20, true);
});

test("同一仓库同名 Skill：优先保留非隐藏目录、层级浅的那份", async () => {
  const { comparePaths, nameKey } = await import("../src/lib/crawler/run");
  const dirs = [".openclaw/skills/ponytail-debt", "skills/ponytail-debt", "plugins/x/skills/ponytail-debt", ".claude/skills/ponytail-debt"];
  assert.deepEqual([...dirs].sort(comparePaths), [
    "skills/ponytail-debt",
    "plugins/x/skills/ponytail-debt",
    ".claude/skills/ponytail-debt",
    ".openclaw/skills/ponytail-debt",
  ]);
  assert.equal(nameKey("ponytail-debt"), nameKey("Ponytail Debt"));
  assert.notEqual(nameKey("ponytail"), nameKey("ponytail-help"));
});
