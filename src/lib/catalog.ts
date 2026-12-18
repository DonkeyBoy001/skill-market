import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "./db";
import type { Prisma, SkillSource } from "@prisma/client";

/**
 * 首页 / 列表页的数据缓存 60 秒：数据库在美国东部，网站在美国西部，每次都查会慢。
 * 后台保存 Skill 时会立刻清掉缓存（revalidateTag(CATALOG_TAG)）；爬虫新收录的 Skill 最多 1 分钟后出现。
 * 注意：缓存会把 Date 变成字符串，这里返回的数据不要依赖 Date 方法。
 */
export const CATALOG_TAG = "catalog";
const cached = <A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string) =>
  unstable_cache(fn, [key], { revalidate: 60, tags: [CATALOG_TAG] });

const cardInclude = {
  category: true,
  seller: { select: { displayName: true, slug: true } },
  license: true,
  attribution: { select: { stars: true, upstreamRepo: true } },
  images: { where: { kind: "COVER" }, select: { id: true }, take: 1 },
} satisfies Prisma.SkillInclude;

async function listCategoriesRaw() {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { skills: { where: { status: "PUBLISHED" } } } } },
  });
}

export type SkillQuery = { category?: string; source?: SkillSource; q?: string; take?: number; sort?: "latest" | "popular" };

async function listSkillsRaw({ category, source, q, take = 48, sort }: SkillQuery = {}) {
  const where: Prisma.SkillWhereInput = {
    status: "PUBLISHED",
    ...(category ? { category: { slug: category } } : {}),
    ...(source ? { source } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { summary: { contains: q, mode: "insensitive" } },
            { titleEn: { contains: q, mode: "insensitive" } },
            { summaryEn: { contains: q, mode: "insensitive" } },
            { titleZh: { contains: q, mode: "insensitive" } },
            { summaryZh: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { category: { OR: [{ nameZh: { contains: q, mode: "insensitive" } }, { nameEn: { contains: q, mode: "insensitive" } }] } },
            { tags: { some: { tag: { name: { contains: q, mode: "insensitive" } } } } },
          ],
        }
      : {}),
  };
  return db.skill.findMany({
    where,
    take,
    orderBy:
      sort === "latest"
        ? [{ publishedAt: "desc" }, { createdAt: "desc" }]
        : sort === "popular"
          ? [{ attribution: { stars: "desc" } }, { downloadCount: "desc" }]
          : [{ source: "asc" }, { downloadCount: "desc" }, { attribution: { stars: "desc" } }],
    include: cardInclude,
  });
}


/** 最新收录：爬虫最近新加入的开源 Skill（按上架时间倒序） */
function listLatestOpenSourceRaw(take = 6) {
  return listOpenSourceMixed([{ publishedAt: "desc" }, { createdAt: "desc" }], take);
}

/** 热门推荐：按上游仓库 star 数排序 */
function listPopularOpenSourceRaw(take = 6) {
  return listOpenSourceMixed([{ attribution: { stars: "desc" } }, { downloadCount: "desc" }], take);
}

/** 同一个上游仓库最多出现 2 次，避免首页被一个大合集刷屏 */
async function listOpenSourceMixed(orderBy: Prisma.SkillOrderByWithRelationInput[], take: number) {
  const rows = await db.skill.findMany({
    where: { status: "PUBLISHED", source: "OPEN_SOURCE" },
    orderBy,
    take: take * 10,
    include: cardInclude,
  });
  const perRepo = new Map<string, number>();
  return rows
    .filter((s) => {
      const repo = s.attribution?.upstreamRepo ?? s.id;
      const n = perRepo.get(repo) ?? 0;
      perRepo.set(repo, n + 1);
      return n < 2;
    })
    .slice(0, take);
}

/** 详情页「同类推荐」：同分类下的其它 Skill */
async function listRelatedRaw(categoryId: string, excludeId: string, take = 3) {
  return db.skill.findMany({
    where: { status: "PUBLISHED", categoryId, id: { not: excludeId } },
    orderBy: [{ source: "asc" }, { attribution: { stars: "desc" } }],
    take,
    include: cardInclude,
  });
}

/** 已上架 Skill 总数（首页统计用） */
async function countSkillsRaw() {
  return db.skill.count({ where: { status: "PUBLISHED" } });
}

export const listRelated = cached(listRelatedRaw, "listRelated");
export const countSkills = cached(countSkillsRaw, "countSkills");
export const listCategories = cached(listCategoriesRaw, "listCategories");
export const listSkills = cached(listSkillsRaw, "listSkills");
export const listLatestOpenSource = cached(listLatestOpenSourceRaw, "listLatestOpenSource");
export const listPopularOpenSource = cached(listPopularOpenSourceRaw, "listPopularOpenSource");

async function getSkillRaw(slug: string) {
  return db.skill.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: true,
      license: true,
      seller: { select: { displayName: true, slug: true, isOfficial: true } },
      attribution: { include: { license: true } },
      tags: { include: { tag: true } },
      images: { select: { id: true, kind: true, width: true, height: true }, orderBy: { sortOrder: "asc" } },
      versions: { where: { isLatest: true }, take: 1 },
    },
  });
}

/**
 * 详情页的 Skill 数据：跨请求缓存 60 秒（和列表页一样，后台保存时立刻清掉），
 * 再用 React cache 让同一次请求里 generateMetadata 和页面只查一次。
 */
export const getSkill = cache(cached(getSkillRaw, "getSkill"));
