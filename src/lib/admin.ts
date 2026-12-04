import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * 管理后台的简易口令登录：口令放在环境变量 ADMIN_PASSWORD（Render 控制台填写，不进代码库）。
 * 登录后 cookie 里只存口令的 HMAC，不存口令本身。正式账号体系上线后可改为按 User.role = ADMIN 判断。
 */
export const ADMIN_COOKIE = "admin_token";

function expectedToken(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.length < 8) return null; // 未设置或太短时后台关闭
  return createHmac("sha256", pw).update("skill-market-admin").digest("hex");
}

export function adminEnabled(): boolean {
  return expectedToken() !== null;
}

export function checkPassword(input: string): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !adminEnabled()) return null;
  const a = Buffer.from(input);
  const b = Buffer.from(pw);
  return a.length === b.length && timingSafeEqual(a, b) ? expectedToken() : null;
}

export async function isAdmin(): Promise<boolean> {
  const want = expectedToken();
  const got = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!want || !got || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
