/**
 * 把 src/lib/curated.ts 里的精选开源 Skill 写进数据库（可重复执行，按 slug upsert）。
 * GitHub Actions「Crawl skills」每天会先跑这一步；也可以本地手动跑：
 *
 *   DATABASE_URL=... npm run curated
 *   npm run curated -- --dry-run      # 只打包、打印，不连数据库
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { PrismaClient } from "@prisma/client";
import { zipSync } from "fflate";
import { CURATED_SKILLS, type CuratedSkill } from "../src/lib/curated";

const DRY = process.argv.includes("--dry-run");
const ROOT = join(__dirname, "..", "curated");

/** curated/<dir>/ 下的文件（含子文件夹）打成 zip，文件放在 zip 根目录（解压到 ~/.claude/skills/<slug>/ 即可用） */
export function packCurated(dir: string): { zip: Uint8Array; sha256: string } {
  const base = join(ROOT, dir);
  const files: Record<string, Uint8Array> = {};
  const paths = readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.endsWith(".pyc"))
    .map((e) => relative(base, join(e.parentPath, e.name)).split(sep).join("/"))
    .sort();
  for (const p of paths) files[p] = new Uint8Array(readFileSync(join(base, p)));
  if (!files["SKILL.md"]) throw new Error(`curated/${dir} 里没有 SKILL.md`);
  const zip = zipSync(files, { mtime: new Date("2026-01-01T00:00:00Z") });
  return { zip, sha256: createHash("sha256").update(zip).digest("hex") };
}

async function importOne(db: PrismaClient, s: CuratedSkill) {
  const { zip, sha256 } = packCurated(s.dir);
  const [seller, category, license] = await Promise.all([
    db.seller.findUnique({ where: { slug: "official" } }),
    db.category.findUnique({ where: { slug: s.categorySlug } }),
    db.license.findUnique({ where: { spdxId: s.spdxId } }),
  ]);
  if (!seller || !category || !license) throw new Error("缺少官方卖家/分类/许可证，请先运行 npm run db:seed");
  const tagIds = (await db.tag.findMany({ where: { slug: { in: s.tags } }, select: { id: true } })).map((t) => t.id);

  const content = {
    title: s.title,
    summary: s.summary,
    description: s.description,
    titleZh: s.title,
    summaryZh: s.summary,
    titleEn: s.titleEn,
    summaryEn: s.summaryEn,
    descriptionEn: s.descriptionEn,
    source: "OPEN_SOURCE" as const,
    status: "PUBLISHED" as const,
    priceCents: 0,
    priceUsdCents: null,
    categoryId: category.id,
    licenseId: license.id,
  };
  const attribution = {
    upstreamRepo: s.upstreamRepo,
    upstreamPath: s.upstreamPath,
    upstreamCommit: s.upstreamCommit,
    authors: s.authors,
    copyrightNotice: s.copyrightNotice,
    licenseId: license.id,
    licenseText: readFileSync(join(ROOT, s.dir, "LICENSE"), "utf8"),
    contentHash: null, // 留空 = 手工录入，自动抓取不会覆盖
  };

  const skill = await db.skill.upsert({
    where: { slug: s.slug },
    create: { ...content, slug: s.slug, sellerId: seller.id, publishedAt: new Date() },
    update: content,
  });
  await db.attribution.upsert({ where: { skillId: skill.id }, create: { ...attribution, skillId: skill.id }, update: attribution });
  for (const tagId of tagIds) {
    await db.skillTag.upsert({ where: { skillId_tagId: { skillId: skill.id, tagId } }, create: { skillId: skill.id, tagId }, update: {} });
  }
  await db.$transaction([
    db.skillVersion.updateMany({ where: { skillId: skill.id, NOT: { version: s.version } }, data: { isLatest: false } }),
    db.skillVersion.upsert({
      where: { skillId_version: { skillId: skill.id, version: s.version } },
      create: { skillId: skill.id, version: s.version, fileKey: `curated/${s.dir}`, fileData: Buffer.from(zip), fileSize: zip.byteLength, sha256, isLatest: true },
      update: { fileKey: `curated/${s.dir}`, fileData: Buffer.from(zip), fileSize: zip.byteLength, sha256, isLatest: true },
    }),
  ]);
  // 自动抓取可能早已收录过同一个上游 Skill：下架那张卡片，避免重复
  const dup = await db.skill.updateMany({
    where: {
      id: { not: skill.id },
      status: { in: ["PUBLISHED", "IN_REVIEW"] },
      attribution: { contentHash: { not: null }, upstreamRepo: { equals: s.upstreamRepo, mode: "insensitive" }, upstreamPath: s.upstreamPath },
    },
    data: { status: "ARCHIVED" },
  });
  if (dup.count) console.log(`  下架自动抓取的重复卡片 ${dup.count} 张`);
  console.log(`  已上架 ${s.slug}（${zip.byteLength} 字节）`);
}

async function main() {
  console.log(`精选 Skill：${CURATED_SKILLS.length} 个`);
  if (DRY) {
    for (const s of CURATED_SKILLS) console.log(`  [dry-run] ${s.slug} zip ${packCurated(s.dir).zip.byteLength} 字节`);
    return;
  }
  if (!process.env.DATABASE_URL) throw new Error("缺少 DATABASE_URL");
  const db = new PrismaClient();
  try {
    for (const s of CURATED_SKILLS) await importOne(db, s);
  } finally {
    await db.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
