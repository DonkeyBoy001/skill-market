import { db } from "./db";
import type { Prisma, SkillSource } from "@prisma/client";

export async function listCategories() {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { skills: { where: { status: "PUBLISHED" } } } } },
  });
}

export type SkillQuery = { category?: string; source?: SkillSource; q?: string; take?: number; sort?: "latest" };

export async function listSkills({ category, source, q, take = 48, sort }: SkillQuery = {}) {
  const where: Prisma.SkillWhereInput = {
    status: "PUBLISHED",
    ...(category ? { category: { slug: category } } : {}),
    ...(source ? { source } : {}),
    ...(q
      ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { summary: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
  return db.skill.findMany({
    where,
    take,
    orderBy:
      sort === "latest"
        ? [{ publishedAt: "desc" }, { createdAt: "desc" }]
        : [{ source: "asc" }, { downloadCount: "desc" }, { attribution: { stars: "desc" } }],
    include: { category: true, seller: { select: { displayName: true, slug: true } }, license: true },
  });
}

const cardInclude = {
  category: true,
  seller: { select: { displayName: true, slug: true } },
  license: true,
} satisfies Prisma.SkillInclude;

/** 最新收录：爬虫最近新加入的开源 Skill（按上架时间倒序） */
export function listLatestOpenSource(take = 6) {
  return listOpenSourceMixed([{ publishedAt: "desc" }, { createdAt: "desc" }], take);
}

/** 热门推荐：按上游仓库 star 数排序 */
export function listPopularOpenSource(take = 6) {
  return listOpenSourceMixed([{ attribution: { stars: "desc" } }, { downloadCount: "desc" }], take);
}

/** 同一个上游仓库最多出现 2 次，避免首页被一个大合集刷屏 */
async function listOpenSourceMixed(orderBy: Prisma.SkillOrderByWithRelationInput[], take: number) {
  const rows = await db.skill.findMany({
    where: { status: "PUBLISHED", source: "OPEN_SOURCE" },
    orderBy,
    take: take * 10,
    include: { ...cardInclude, attribution: { select: { upstreamRepo: true } } },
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

export async function getSkill(slug: string) {
  return db.skill.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: true,
      license: true,
      seller: { select: { displayName: true, slug: true, isOfficial: true } },
      attribution: { include: { license: true } },
      tags: { include: { tag: true } },
      versions: { where: { isLatest: true }, take: 1 },
    },
  });
}
