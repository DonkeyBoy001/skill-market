import { cookies, headers } from "next/headers";
import { db } from "./db";
import { allowMocks, DEMO_COOKIE, DEMO_EMAIL_DOMAIN, isDemoMode } from "./demo";

/**
 * 登录尚未接入（计划用 Auth.js：邮箱 + GitHub，国内再加微信登录）。
 * 目前开发环境可通过请求头 `x-dev-user-email` 或 cookie `dev_user_email` 模拟登录用户。
 * 演示模式（DEMO_MODE=1）下每位访客自动获得一个游客账号（见 src/proxy.ts）。
 * 生产环境且未开演示模式时一律返回 null。
 */
export async function getCurrentUser() {
  if (!allowMocks()) return null;
  const email = (await headers()).get("x-dev-user-email") ?? (await cookies()).get(DEMO_COOKIE)?.value;
  if (!email) return null;
  if (isDemoMode() && email.endsWith(`@${DEMO_EMAIL_DOMAIN}`)) {
    return db.user.upsert({ where: { email }, create: { email, name: "游客" }, update: {} });
  }
  return db.user.findUnique({ where: { email } });
}
