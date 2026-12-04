import { z } from "zod";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";

const Body = z.object({ email: z.string().max(200), password: z.string().max(200) });

/** 邮箱 + 密码登录 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "请输入邮箱和密码" }, { status: 400 });
  const email = parsed.data.email.trim().toLowerCase();

  if (!rateLimit(`login:${clientIp(req)}`, 30) || !rateLimit(`login:${email}`, 10)) {
    return Response.json({ error: "尝试次数过多，请 15 分钟后再试" }, { status: 429 });
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    const hint = user?.githubId && !user.passwordHash ? "该账号通过 GitHub 注册，请用 GitHub 登录" : "邮箱或密码不正确";
    return Response.json({ error: hint }, { status: 401 });
  }
  await createSession(user.id);
  return Response.json({ ok: true });
}
