/**
 * Skill 抓取主流程（由 scripts/crawl-skills.ts 调用，GitHub Actions 每天定时跑一次）。
 *
 * 1. 发现：GitHub 仓库搜索（按 topic，最近有更新、star 达标）+ 固定的种子仓库
 * 2. 过滤：跳过 fork / 已归档 / 非宽松协议的仓库；仓库没变化（pushed_at 一样）就跳过
 * 3. 读取：仓库文件树里找出所有 SKILL.md，读原文，解析 name / description
 * 4. 授权：Skill 目录自带 LICENSE 或 frontmatter 写了 license 时以它为准；认不出就不收
 * 5. 去重：同一上游路径只对应一条；内容指纹相同（别人复制的）只收第一次见到的；
 *    同一仓库里同名的 Skill（给不同工具准备的副本，如 skills/x 和 .openclaw/skills/x）只收最规范的那份
 * 6. 入库：自动分类，开源 Skill 一律免费，保存来源、作者、版权行和 LICENSE 全文
 */
import { createHash } from "node:crypto";
import type { PrismaClient, SkillStatus } from "@prisma/client";
import { canList } from "../licensing";
import { classifySkill } from "./classify";
import { GitHub, RateLimitError, type GhRepo, type GhTreeEntry } from "./github";
import { detectLicenseFromText, extractCopyright, isDenied, normalizeLicenseName, PERMISSIVE } from "./license";
import { humanizeName, parseSkillMd, truncate } from "./skillmd";

export type CrawlOptions = {
  minStars: number;
  lookbackDays: number;
  maxRepos: number;
  maxSkillsPerRepo: number;
  autoPublish: boolean;
  force: boolean;
  dryRun: boolean;
  /** 只抓这些仓库（调试用），为空则走搜索 */
  onlyRepos?: string[];
};

export const DEFAULT_OPTIONS: CrawlOptions = {
  minStars: 20,
  lookbackDays: 30,
  maxRepos: 40,
  maxSkillsPerRepo: 30,
  autoPublish: true,
  force: false,
  dryRun: false,
};

/** 每次都会检查的高质量仓库 */
export const SEED_REPOS = ["anthropics/skills"];

/** 用来发现新 Skill 仓库的 GitHub topic */
export const DISCOVERY_TOPICS = ["claude-skills", "agent-skills", "claude-code-skills", "skill-md", "anthropic-skills"];

const IGNORED_DIRS = /(^|\/)(node_modules|vendor|fixtures?|__tests__|test-data|\.git)(\/|$)/i;

export type CrawlStats = {
  reposFound: number;
  reposScanned: number;
  reposUnchanged: number;
  added: string[];
  updated: number;
  archived: number;
  /** 清理掉的重复卡片数 */
  deduped: number;
  skipped: Record<string, number>;
  stoppedEarly?: string;
};

type Ctx = {
  db: PrismaClient;
  gh: GitHub;
  opts: CrawlOptions;
  stats: CrawlStats;
  sellerId: string;
  licenseIds: Map<string, string>;
  categoryIds: Map<string, string>;
  tagIds: string[];
  seenHashes: Set<string>;
  log: (msg: string) => void;
};

export async function crawl(db: PrismaClient, partial: Partial<CrawlOptions> = {}, log = console.log): Promise<CrawlStats> {
  const opts = { ...DEFAULT_OPTIONS, ...partial };
  const gh = new GitHub();
  const stats: CrawlStats = { reposFound: 0, reposScanned: 0, reposUnchanged: 0, added: [], updated: 0, archived: 0, deduped: 0, skipped: {} };

  const seller = await db.seller.findFirst({ where: { isOfficial: true } });
  if (!seller) throw new Error("没有官方卖家，请先运行 npm run db:seed");
  const licenses = await db.license.findMany();
  const categories = await db.category.findMany({ where: { parentId: null } });
  const tagIds = await ensureTags(db);
  const ctx: Ctx = {
    db,
    gh,
    opts,
    stats,
    sellerId: seller.id,
    // 只保留「爬虫认可」且「本站规则允许上架」的协议
    licenseIds: new Map(licenses.filter((l) => PERMISSIVE.has(l.spdxId) && canList(l)).map((l) => [l.spdxId, l.id])),
    categoryIds: new Map(categories.map((c) => [c.slug, c.id])),
    tagIds,
    seenHashes: new Set(),
    log,
  };

  try {
    const repos = await discover(ctx);
    stats.reposFound = repos.length;
    log(`发现候选仓库 ${repos.length} 个`);
    for (const repo of repos) {
      await crawlRepo(ctx, repo);
    }
  } catch (e) {
    if (e instanceof RateLimitError) stats.stoppedEarly = e.message;
    else throw e;
  }
  stats.deduped = await dedupeExisting(db, opts.dryRun, log);
  log(`GitHub API 调用 ${gh.apiCalls} 次`);
  return stats;
}

function skip(ctx: Ctx, reason: string, detail?: string) {
  ctx.stats.skipped[reason] = (ctx.stats.skipped[reason] ?? 0) + 1;
  if (detail) ctx.log(`  跳过（${reason}）${detail}`);
}

async function ensureTags(db: PrismaClient): Promise<string[]> {
  const tags = [
    { slug: "claude-code", name: "Claude Code", kind: "TOOL" as const },
    { slug: "github-community", name: "GitHub 社区", kind: "SOURCE" as const },
  ];
  const ids: string[] = [];
  for (const t of tags) ids.push((await db.tag.upsert({ where: { slug: t.slug }, create: t, update: {} })).id);
  return ids;
}

async function discover(ctx: Ctx): Promise<GhRepo[]> {
  const { gh, opts } = ctx;
  const byName = new Map<string, GhRepo>();
  const seeds = opts.onlyRepos?.length ? opts.onlyRepos : SEED_REPOS;
  for (const name of seeds) {
    const r = await gh.getRepo(name);
    if (r) byName.set(r.full_name.toLowerCase(), r);
  }
  if (!opts.onlyRepos?.length) {
    const since = new Date(Date.now() - opts.lookbackDays * 86_400_000).toISOString().slice(0, 10);
    for (const topic of DISCOVERY_TOPICS) {
      // 最近更新的（找新东西）+ 最热门的（保证质量）
      for (const sort of ["updated", "stars"] as const) {
        const res = await gh.searchRepos(`topic:${topic} stars:>=${opts.minStars} pushed:>=${since}`, sort);
        for (const r of res?.items ?? []) byName.set(r.full_name.toLowerCase(), r);
      }
    }
  }
  const seedSet = new Set(seeds.map((s) => s.toLowerCase()));
  const ok = [...byName.values()].filter((r) => {
    if (r.fork || r.archived || r.disabled) return skip(ctx, "fork 或已归档的仓库"), false;
    const spdx = repoSpdx(r);
    // 仓库没有统一协议（如 anthropics/skills 每个 Skill 单独授权）：继续扫，但只收自带宽松协议声明的 Skill
    if (spdx && !ctx.licenseIds.has(spdx)) return skip(ctx, `仓库协议不允许（${spdx}）`), false;
    return true;
  });
  ok.sort((a, b) => Number(seedSet.has(b.full_name.toLowerCase())) - Number(seedSet.has(a.full_name.toLowerCase())) || b.stargazers_count - a.stargazers_count);
  return ok.slice(0, opts.maxRepos);
}

async function crawlRepo(ctx: Ctx, repo: GhRepo) {
  const { db, gh, opts, log } = ctx;
  const repoUrl = repo.html_url;
  const pushedAt = new Date(repo.pushed_at);

  const managed = await db.attribution.findMany({
    where: { upstreamRepo: repoUrl },
    select: { upstreamPath: true, upstreamUpdatedAt: true, contentHash: true, skillId: true },
  });
  const unchanged = managed.length > 0 && managed.every((a) => a.upstreamUpdatedAt?.getTime() === pushedAt.getTime());
  if (unchanged && !opts.force) {
    ctx.stats.reposUnchanged++;
    // 已有内容的指纹也计入，防止别的仓库复制品被收进来
    managed.forEach((a) => a.contentHash && ctx.seenHashes.add(a.contentHash));
    return;
  }

  log(`扫描 ${repo.full_name}（★${repo.stargazers_count}）`);
  ctx.stats.reposScanned++;
  const sha = await gh.headSha(repo.full_name, repo.default_branch);
  if (!sha) return skip(ctx, "空仓库", repo.full_name);
  const tree = await gh.getTree(repo.full_name, sha);
  if (!tree) return skip(ctx, "读取文件树失败", repo.full_name);

  const files = new Set(tree.tree.filter((e) => e.type === "blob").map((e) => e.path));
  const skillFiles = tree.tree
    .filter((e): e is GhTreeEntry => e.type === "blob" && /(^|\/)SKILL\.md$/i.test(e.path) && !IGNORED_DIRS.test(e.path))
    .sort((a, b) => comparePaths(dirOf(a.path), dirOf(b.path)));
  if (skillFiles.length === 0) return skip(ctx, "仓库里没有 SKILL.md", repo.full_name);
  const capped = skillFiles.length > opts.maxSkillsPerRepo || tree.truncated;
  const picked = skillFiles.slice(0, opts.maxSkillsPerRepo);

  const repoLicense = repoSpdx(repo);
  const repoLicenseText = repoLicense ? await gh.repoLicenseText(repo.full_name) : null;
  const lastSegments = picked.map((f) => dirOf(f.path).split("/").pop() || repo.name);

  const seenPaths = new Set<string>();
  const keptNames = new Set<string>();
  for (const [i, f] of picked.entries()) {
    const dir = dirOf(f.path);
    seenPaths.add(dir);
    const label = `${repo.full_name}/${f.path}`;

    const denied = isDenied(repo.full_name, dir);
    if (denied) {
      skip(ctx, "黑名单", `${label}：${denied}`);
      continue;
    }
    if ((f.size ?? 0) > 200_000) {
      skip(ctx, "SKILL.md 太大", label);
      continue;
    }
    const text = await gh.raw(repo.full_name, sha, f.path);
    if (!text) {
      skip(ctx, "读取失败", label);
      continue;
    }
    const parsed = parseSkillMd(text);
    if (!parsed.name || !parsed.description || parsed.description.length < 20) {
      skip(ctx, "缺少 name/description");
      continue;
    }
    // 同一仓库里已经收了同名 Skill（文件按规范程度排好序，先收的就是最好的那份）：
    // 不收这份副本；之前收录过的会在下面当作「上游已删除」下架
    if (keptNames.has(nameKey(parsed.name))) {
      seenPaths.delete(dir);
      skip(ctx, "同一仓库里的同名副本", label);
      continue;
    }

    // ── 授权：Skill 自己的声明优先 ──
    let spdx: string | null = repoLicense;
    let licenseText = repoLicenseText;
    const localLicense = [...files].find((p) => dirOf(p) === dir && /^(LICEN[CS]E|COPYING)(\.(md|txt))?$/i.test(p.split("/").pop()!));
    if (localLicense && dir !== "") {
      licenseText = await gh.raw(repo.full_name, sha, localLicense);
      spdx = licenseText ? detectLicenseFromText(licenseText) : null;
    } else if (parsed.license) {
      spdx = normalizeLicenseName(parsed.license);
    }
    if (!spdx || !ctx.licenseIds.has(spdx)) {
      skip(ctx, "Skill 自身协议不允许或无法识别", `${label}（${parsed.license ?? localLicense ?? "?"}）`);
      continue;
    }

    // ── 去重 ──
    const contentHash = sha256(`${parsed.name}\n${parsed.description}\n${parsed.body}`.replace(/\s+/g, " ").trim().toLowerCase());
    const existing = managed.find((a) => (a.upstreamPath ?? "") === dir);
    if (!existing) {
      const dupInRun = ctx.seenHashes.has(contentHash);
      const dupInDb = !dupInRun && (await db.attribution.findFirst({ where: { contentHash }, select: { id: true } }));
      if (dupInRun || dupInDb) {
        skip(ctx, "重复内容（其他仓库已收录）", label);
        continue;
      }
    }
    ctx.seenHashes.add(contentHash);
    keptNames.add(nameKey(parsed.name));

    const needsSuffix = lastSegments.filter((s) => s === lastSegments[i]).length > 1;
    await upsertSkill(ctx, { repo, sha, dir, parsed, spdx, licenseText, contentHash, pushedAt, existing, needsSuffix });
  }

  // 上游删掉的 Skill：下架（只处理爬虫自己收录的，且本次完整扫描了整个仓库）
  if (!capped && !opts.dryRun) {
    const gone = managed.filter((a) => a.contentHash && !seenPaths.has(a.upstreamPath ?? ""));
    if (gone.length) {
      const r = await db.skill.updateMany({ where: { id: { in: gone.map((a) => a.skillId) }, status: "PUBLISHED" }, data: { status: "ARCHIVED" } });
      ctx.stats.archived += r.count;
    }
  }
}

async function upsertSkill(
  ctx: Ctx,
  a: {
    repo: GhRepo;
    sha: string;
    dir: string;
    parsed: ReturnType<typeof parseSkillMd>;
    spdx: string;
    licenseText: string | null;
    contentHash: string;
    pushedAt: Date;
    existing?: { skillId: string; contentHash: string | null };
    needsSuffix: boolean;
  },
) {
  const { db, opts, log } = ctx;
  const { repo, parsed } = a;
  const name = parsed.name!;
  const licenseId = ctx.licenseIds.get(a.spdx)!;
  const categorySlug = classifySkill({ name, description: parsed.description!, body: parsed.body });
  const upstreamPath = a.dir;
  const fileKey = `github:${repo.full_name}@${a.sha}/${upstreamPath ? upstreamPath + "/" : ""}SKILL.md`;

  const content = {
    title: truncate(humanizeName(name), 80),
    summary: truncate(parsed.description!, 200),
    description: parsed.body.length > 30_000 ? parsed.body.slice(0, 30_000) + "\n\n…（内容较长，完整版见上游仓库）" : parsed.body,
    categoryId: ctx.categoryIds.get(categorySlug)!,
    licenseId,
  };
  const attribution = {
    upstreamRepo: repo.html_url,
    upstreamPath,
    upstreamCommit: a.sha,
    authors: [repo.owner.login],
    copyrightNotice: a.licenseText ? extractCopyright(a.licenseText) : null,
    licenseId,
    licenseText: a.licenseText?.slice(0, 20_000) ?? null,
    contentHash: a.contentHash,
    stars: repo.stargazers_count,
    upstreamUpdatedAt: a.pushedAt,
    fetchedAt: new Date(),
  };
  const version = a.sha.slice(0, 7);

  if (opts.dryRun) {
    log(`  [dry-run] ${a.existing ? "更新" : "新增"} ${repo.full_name}/${upstreamPath || "."} → ${categorySlug} (${a.spdx})`);
    if (!a.existing) ctx.stats.added.push(`${repo.full_name}/${upstreamPath}`);
    return;
  }

  if (a.existing) {
    // 手工录入的（没有 contentHash）不覆盖内容，只刷新 star 和更新时间
    if (!a.existing.contentHash) {
      await db.attribution.update({ where: { skillId: a.existing.skillId }, data: { stars: attribution.stars, upstreamUpdatedAt: a.pushedAt } });
      return;
    }
    await db.$transaction([
      db.skill.update({ where: { id: a.existing.skillId }, data: content }),
      db.attribution.update({ where: { skillId: a.existing.skillId }, data: attribution }),
      db.skillVersion.updateMany({ where: { skillId: a.existing.skillId }, data: { isLatest: false } }),
      db.skillVersion.upsert({
        where: { skillId_version: { skillId: a.existing.skillId, version } },
        create: { skillId: a.existing.skillId, version, fileKey, isLatest: true },
        update: { isLatest: true, fileKey },
      }),
    ]);
    ctx.stats.updated++;
    return;
  }

  const slug = await uniqueSlug(db, makeSlug(repo, upstreamPath, a.needsSuffix));
  const status: SkillStatus = opts.autoPublish ? "PUBLISHED" : "IN_REVIEW";
  await db.skill.create({
    data: {
      ...content,
      slug,
      source: "OPEN_SOURCE",
      status,
      priceCents: 0,
      sellerId: ctx.sellerId,
      publishedAt: opts.autoPublish ? new Date() : null,
      tags: { create: ctx.tagIds.map((tagId) => ({ tagId })) },
      versions: { create: { version, fileKey, isLatest: true } },
      attribution: { create: attribution },
    },
  });
  ctx.stats.added.push(slug);
  log(`  新增 ${slug} → ${categorySlug}`);
}

/** 仓库整体协议；GitHub 认不出（NOASSERTION）或没有 LICENSE 时返回 null */
function repoSpdx(r: GhRepo): string | null {
  const id = r.license?.spdx_id;
  return id && id !== "NOASSERTION" ? id : null;
}

/** 同名判断用：忽略大小写和 - _ 空格等分隔符 */
export function nameKey(name: string): string {
  return slugify(name);
}

/**
 * 同一仓库里多份同名 Skill 时，哪份更「规范」：排在前面的优先保留。
 * 1. 不在隐藏目录里（.openclaw/、.claude/、.cursor/ 这类通常是给某个工具准备的副本）
 * 2. 目录层级更浅
 * 3. 路径字母序（保证结果稳定）
 */
export function comparePaths(a: string, b: string): number {
  const hidden = (p: string) => Number(p.split("/").some((seg) => seg.startsWith(".")));
  const depth = (p: string) => (p ? p.split("/").length : 0);
  return hidden(a) - hidden(b) || depth(a) - depth(b) || a.localeCompare(b);
}

/**
 * 清理数据库里已有的重复卡片：同一上游仓库、同名（标题相同）的爬虫收录 Skill 只留一份，其余下架（ARCHIVED，可恢复）。
 * 保留规则同 comparePaths。手工录入/精选的（没有 contentHash）不动。
 */
export async function dedupeExisting(db: PrismaClient, dryRun = false, log = console.log): Promise<number> {
  const rows = await db.attribution.findMany({
    where: { contentHash: { not: null }, skill: { status: { in: ["PUBLISHED", "IN_REVIEW"] } } },
    select: { skillId: true, upstreamRepo: true, upstreamPath: true, skill: { select: { slug: true, title: true } } },
  });
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = `${r.upstreamRepo.toLowerCase()}\n${nameKey(r.skill.title)}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const archive: string[] = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    g.sort((a, b) => comparePaths(a.upstreamPath ?? "", b.upstreamPath ?? ""));
    for (const r of g.slice(1)) {
      archive.push(r.skillId);
      log(`  重复下架 ${r.skill.slug}（保留 ${g[0].skill.slug}）`);
    }
  }
  if (archive.length && !dryRun) {
    await db.skill.updateMany({ where: { id: { in: archive } }, data: { status: "ARCHIVED" } });
  }
  return archive.length;
}

function dirOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}

function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function makeSlug(repo: Pick<GhRepo, "owner" | "name">, dir: string, withHash: boolean): string {
  const last = dir.split("/").pop() || repo.name;
  let base = slugify(`${repo.owner.login}-${repo.name === last ? "" : repo.name + "-"}${last}`);
  if (base.length > 70) base = base.slice(0, 70).replace(/-+$/, "");
  return withHash ? `${base}-${sha256(dir).slice(0, 6)}` : base || `skill-${sha256(dir).slice(0, 8)}`;
}

async function uniqueSlug(db: PrismaClient, slug: string): Promise<string> {
  let s = slug;
  for (let n = 2; await db.skill.findUnique({ where: { slug: s }, select: { id: true } }); n++) s = `${slug}-${n}`;
  return s;
}
