import { unstable_cache } from "next/cache";
import { CATALOG_TAG } from "./catalog";
import { db } from "./db";

export class ReviewError extends Error {}

/**
 * 写评价（每人每个 Skill 一条，再次提交就是修改）。只有买过或领取过的人能评价。
 * 写完重新统计平均分，存到 Skill 上，列表页直接读。
 */
export async function saveReview(userId: string, skillId: string, rating: number, content?: string | null) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ReviewError("评分需要 1 到 5 星");
  const owned = await db.entitlement.findUnique({ where: { userId_skillId: { userId, skillId } } });
  if (!owned) throw new ReviewError("购买或领取后才能评价");
  const text = content?.trim().slice(0, 1000) || null;

  await db.$transaction(async (tx) => {
    await tx.review.upsert({
      where: { userId_skillId: { userId, skillId } },
      create: { userId, skillId, rating, content: text },
      update: { rating, content: text },
    });
    const agg = await tx.review.aggregate({ where: { skillId }, _avg: { rating: true }, _count: true });
    await tx.skill.update({ where: { id: skillId }, data: { ratingAvg: agg._avg.rating, ratingCount: agg._count } });
  });
}

/** 详情页展示的评价：昵称只露出前几个字，邮箱不公开。缓存 60 秒，写评价时立刻清掉（见 reviews route） */
export const listReviews = unstable_cache(listReviewsRaw, ["listReviews"], { revalidate: 60, tags: [CATALOG_TAG] });

async function listReviewsRaw(skillId: string, take = 20) {
  const rows = await db.review.findMany({
    where: { skillId },
    orderBy: { createdAt: "desc" },
    take,
    select: { id: true, rating: true, content: true, createdAt: true, userId: true, user: { select: { name: true, githubLogin: true } } },
  });
  return rows.map((r) => ({ ...r, author: maskName(r.user.name ?? r.user.githubLogin) }));
}

export function maskName(name: string | null | undefined): string | null {
  if (!name || name === "游客") return null;
  const chars = [...name];
  return chars.length <= 2 ? `${chars[0]}*` : `${chars.slice(0, 2).join("")}${"*".repeat(Math.min(3, chars.length - 2))}`;
}
