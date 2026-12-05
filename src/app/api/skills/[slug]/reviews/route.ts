import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { ReviewError, saveReview } from "@/lib/reviews";

const Body = z.object({ rating: z.number().int().min(1).max(5), content: z.string().max(1000).optional() });

/** 提交 / 修改评价 */
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });
  if (!rateLimit(`review:${clientIp(req)}`, 20)) return Response.json({ error: "操作太频繁，请稍后再试" }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "评分需要 1 到 5 星" }, { status: 400 });
  const skill = await db.skill.findFirst({ where: { slug: (await params).slug, status: "PUBLISHED" }, select: { id: true } });
  if (!skill) return Response.json({ error: "未找到" }, { status: 404 });

  try {
    await saveReview(user.id, skill.id, parsed.data.rating, parsed.data.content);
  } catch (e) {
    if (e instanceof ReviewError) return Response.json({ error: e.message }, { status: 403 });
    throw e;
  }
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ ok: true });
}
