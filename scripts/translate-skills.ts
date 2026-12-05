/**
 * 把还没有中文版的英文开源 Skill（标题 + 一句话介绍）翻译成中文，写入 titleZh / summaryZh。
 * 每天爬虫跑完后在 GitHub Actions 里接着跑；没配 TRANSLATE_API_KEY 时直接跳过。
 *
 *   npm run translate                 # 默认最多翻 200 个
 *   npm run translate -- --limit 20
 *   npm run translate -- --dry-run    # 只打印，不写库
 */
import { PrismaClient } from "@prisma/client";
import { needsTranslation, translateBatch, type TranslateItem } from "../src/lib/translate";

const argv = process.argv.slice(2);
const limitArg = argv.indexOf("--limit");
const LIMIT = limitArg >= 0 ? Number(argv[limitArg + 1]) : 200;
const DRY = argv.includes("--dry-run");
const BATCH = 10;

async function main() {
  if (!process.env.TRANSLATE_API_KEY) {
    console.log("没有配置 TRANSLATE_API_KEY，跳过翻译。");
    return;
  }
  const db = new PrismaClient();
  try {
    const rows = await db.skill.findMany({
      where: { status: "PUBLISHED", titleZh: null },
      select: { id: true, title: true, summary: true },
      orderBy: [{ attribution: { stars: "desc" } }, { createdAt: "desc" }],
      take: LIMIT * 2,
    });
    const todo: TranslateItem[] = rows.filter((r) => needsTranslation(r.title + r.summary)).slice(0, LIMIT);
    console.log(`待翻译 ${todo.length} 个`);
    let done = 0;
    for (let i = 0; i < todo.length; i += BATCH) {
      const batch = todo.slice(i, i + BATCH);
      try {
        const out = await translateBatch(batch);
        for (const r of out) {
          console.log(`  ${batch.find((b) => b.id === r.id)?.title} → ${r.titleZh}`);
          if (!DRY) await db.skill.update({ where: { id: r.id }, data: { titleZh: r.titleZh, summaryZh: r.summaryZh } });
          done++;
        }
      } catch (e) {
        console.error(`  第 ${i / BATCH + 1} 批失败：${(e as Error).message}`);
      }
    }
    console.log(`完成 ${done} 个`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      const { appendFileSync } = await import("node:fs");
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n## 中文翻译\n- 本次翻译 ${done} / ${todo.length} 个 Skill\n`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
