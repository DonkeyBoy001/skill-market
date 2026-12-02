import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** 领取免费 Skill：直接发放 Entitlement */
export async function POST(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });

  const skill = await db.skill.findFirst({ where: { slug: (await params).slug, status: "PUBLISHED" } });
  if (!skill) return Response.json({ error: "未找到" }, { status: 404 });
  if (skill.priceCents > 0) return Response.json({ error: "付费 Skill 请下单购买" }, { status: 400 });

  await db.entitlement.upsert({
    where: { userId_skillId: { userId: user.id, skillId: skill.id } },
    create: { userId: user.id, skillId: skill.id },
    update: {},
  });
  return Response.json({ ok: true });
}
