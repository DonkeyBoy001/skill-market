import { db } from "./db";
import type { Prisma, SkillSource } from "@prisma/client";

export async function listCategories() {
  return db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { skills: { where: { status: "PUBLISHED" } } } } },
  });
}

export type SkillQuery = { category?: string; source?: SkillSource; q?: string; take?: number };

export async function listSkills({ category, source, q, take = 48 }: SkillQuery = {}) {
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
    orderBy: [{ source: "asc" }, { downloadCount: "desc" }],
    include: { category: true, seller: { select: { displayName: true, slug: true } }, license: true },
  });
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
