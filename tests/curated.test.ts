import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { CURATED_SKILLS } from "../src/lib/curated";
import { parseFrontmatter } from "../src/lib/skill-package";
import { packCurated } from "../scripts/import-curated";

test("精选 Skill 都能打包，含 SKILL.md 和 LICENSE，name 与 slug 一致", () => {
  for (const s of CURATED_SKILLS) {
    const files = unzipSync(packCurated(s.dir).zip);
    assert.ok(files["LICENSE"], `${s.slug} 缺 LICENSE`);
    const fm = parseFrontmatter(strFromU8(files["SKILL.md"]));
    assert.equal(fm.name, s.slug);
    assert.ok(fm.description);
  }
});

test("打包结果稳定（同样文件 sha256 不变）", () => {
  for (const s of CURATED_SKILLS) assert.equal(packCurated(s.dir).sha256, packCurated(s.dir).sha256);
});

test("子文件夹里的文件也会打进 zip", () => {
  const files = unzipSync(packCurated("book-to-skill").zip);
  assert.ok(files["scripts/extract.py"]);
  assert.ok(files["book_to_skill/parsers/pdf.py"]);
});
