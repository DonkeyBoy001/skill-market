import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { PUBLIC_SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** 网站地图：首页、分类页和所有已上架 Skill，方便搜索引擎收录 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, skills] = await Promise.all([
    db.category.findMany({ where: { parentId: null }, select: { slug: true } }),
    db.skill.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 45000 }),
  ]);
  return [
    { url: `${PUBLIC_SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${PUBLIC_SITE_URL}/skills`, changeFrequency: "daily", priority: 0.8 },
    { url: `${PUBLIC_SITE_URL}/guide`, changeFrequency: "monthly", priority: 0.5 },
    ...categories.map((c) => ({ url: `${PUBLIC_SITE_URL}/skills?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...skills.map((s) => ({ url: `${PUBLIC_SITE_URL}/skills/${encodeURIComponent(s.slug)}`, lastModified: s.updatedAt, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
