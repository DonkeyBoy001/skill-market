import { cookies, headers } from "next/headers";
import { db } from "./db";

/**
 * 登录尚未接入（计划用 Auth.js：邮箱 + GitHub，国内再加微信登录）。
 * 目前开发环境可通过请求头 `x-dev-user-email` 或 cookie `dev_user_email` 模拟登录用户，生产环境一律返回 null。
 */
export async function getCurrentUser() {
  if (process.env.NODE_ENV === "production") return null;
  const email = (await headers()).get("x-dev-user-email") ?? (await cookies()).get("dev_user_email")?.value;
  if (!email) return null;
  return db.user.findUnique({ where: { email } });
}
