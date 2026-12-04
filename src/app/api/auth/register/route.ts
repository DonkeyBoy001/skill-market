import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, PASSWORD_MIN } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

const Body = z.object({
  email: z.email().max(200),
  password: z.string().min(PASSWORD_MIN).max(200),
  name: z.string().trim().max(50).optional(),
});

/** 邮箱 + 密码注册，成功后直接登录 */
export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 10)) {
    return Response.json({ error: "操作太频繁，请稍后再试" }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: `请填写有效邮箱，密码至少 ${PASSWORD_MIN} 位` }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    const hint = existing.githubId && !existing.passwordHash ? "，请用 GitHub 登录" : "，请直接登录";
    return Response.json({ error: `该邮箱已注册${hint}` }, { status: 409 });
  }

  const user = await db.user.create({
    data: { email, name: parsed.data.name || null, passwordHash: await hashPassword(parsed.data.password) },
  });
  await createSession(user.id);
  return Response.json({ ok: true });
}
