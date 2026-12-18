/**
 * 抓取 GitHub 上公开的最新 Agent Skills，写入数据库。
 *
 *   npm run crawl                      # 正常运行
 *   npm run crawl -- --dry-run         # 只打印，不写库
 *   npm run crawl -- --repo owner/name # 只抓某个仓库（调试）
 *
 * 环境变量（都有默认值）：
 *   DATABASE_URL            必填
 *   GITHUB_TOKEN            可选；GitHub Actions 里自动提供。没有时每小时只有 60 次 API 配额
 *   CRAWL_MIN_STARS         仓库最少 star 数，默认 20
 *   CRAWL_LOOKBACK_DAYS     只看最近 N 天有更新的仓库，默认 30
 *   CRAWL_MAX_REPOS         每次最多扫描多少个仓库，默认 40
 *   CRAWL_AUTO_PUBLISH      1=直接上架（默认），0=放进「待审核」不在网站显示
 *   CRAWL_FORCE             1=仓库没变化也重新抓
 */
import { PrismaClient } from "@prisma/client";
import { crawl, DEFAULT_OPTIONS } from "../src/lib/crawler/run";

const argv = process.argv.slice(2);
const env = (k: string) => process.env[k]?.trim() || undefined;
const num = (k: string, d: number) => (env(k) ? Number(env(k)) : d);
const onlyRepos = argv.flatMap((a, i) => (a === "--repo" && argv[i + 1] ? [argv[i + 1]] : []));

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("缺少 DATABASE_URL");
  const db = new PrismaClient();
  try {
    const stats = await crawl(db, {
      minStars: num("CRAWL_MIN_STARS", DEFAULT_OPTIONS.minStars),
      lookbackDays: num("CRAWL_LOOKBACK_DAYS", DEFAULT_OPTIONS.lookbackDays),
      maxRepos: num("CRAWL_MAX_REPOS", DEFAULT_OPTIONS.maxRepos),
      autoPublish: env("CRAWL_AUTO_PUBLISH") !== "0",
      force: env("CRAWL_FORCE") === "1" || argv.includes("--force"),
      dryRun: argv.includes("--dry-run"),
      onlyRepos,
    });
    console.log("\n── 本次结果 ──");
    console.log(`候选仓库 ${stats.reposFound}，扫描 ${stats.reposScanned}，无变化跳过 ${stats.reposUnchanged}`);
    console.log(`新增 ${stats.added.length}，更新 ${stats.updated}，下架 ${stats.archived}，清理重复 ${stats.deduped}`);
    for (const [reason, n] of Object.entries(stats.skipped)) console.log(`  跳过 · ${reason}：${n}`);
    if (stats.stoppedEarly) console.log(`提前停止：${stats.stoppedEarly}（下次运行会接着抓）`);

    // GitHub Actions 运行摘要
    if (process.env.GITHUB_STEP_SUMMARY) {
      const { appendFileSync } = await import("node:fs");
      const lines = [
        "## Skill 抓取结果",
        `- 候选仓库 ${stats.reposFound}，扫描 ${stats.reposScanned}，无变化 ${stats.reposUnchanged}`,
        `- 新增 **${stats.added.length}**，更新 ${stats.updated}，下架 ${stats.archived}，清理重复 ${stats.deduped}`,
        ...Object.entries(stats.skipped).map(([r, n]) => `- 跳过 · ${r}：${n}`),
        ...(stats.stoppedEarly ? [`- 提前停止：${stats.stoppedEarly}`] : []),
        ...(stats.added.length ? ["", "### 新增", ...stats.added.map((s) => `- ${s}`)] : []),
      ];
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
