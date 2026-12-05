import { cookies, headers } from "next/headers";
import { db } from "./db";
import { allowMocks, DEMO_COOKIE, DEMO_EMAIL_DOMAIN, isDemoMode } from "./demo";
import { getSessionUser } from "./session";

/**
 * 当前登录用户。
 * 1. 真实登录：邮箱密码 / GitHub，会话见 src/lib/session.ts。
 * 2. 仅开发环境或演示模式（DEMO_MODE=1）：没登录时退回模拟用户
 *    （请求头 `x-dev-user-email` 或 cookie `dev_user_email`，演示模式下每位访客自动获得游客账号，见 src/proxy.ts）。
 */
export async function getCurrentUser() {
  const user = await getSessionUser();
  if (user || !allowMocks()) return user;

  const email = (await headers()).get("x-dev-user-email") ?? (await cookies()).get(DEMO_COOKIE)?.value;
  if (!email) return null;
  if (isDemoMode() && email.endsWith(`@${DEMO_EMAIL_DOMAIN}`)) {
    return db.user.upsert({ where: { email }, create: { email, name: "游客" }, update: {} });
  }
  return db.user.findUnique({ where: { email } });
}

export function isGuest(user: { email: string } | null): boolean {
  return Boolean(user?.email.endsWith(`@${DEMO_EMAIL_DOMAIN}`));
}

export function isGithubLoginEnabled(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

/** 只读版的当前用户：和 getCurrentUser 一样，但演示模式下不会为了看页面去新建游客账号（避免每次浏览都写库） */
export async function getViewer() {
  const user = await getSessionUser();
  if (user || !allowMocks()) return user;
  const email = (await headers()).get("x-dev-user-email") ?? (await cookies()).get(DEMO_COOKIE)?.value;
  return email ? db.user.findUnique({ where: { email } }) : null;
}
