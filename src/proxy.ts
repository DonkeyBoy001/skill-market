import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, DEMO_EMAIL_DOMAIN, isDemoMode } from "@/lib/demo";

const SESSION_COOKIE = "sm_session"; // 与 src/lib/session.ts 保持一致（proxy 里不引入数据库代码）

/** 演示模式下给没有身份（未登录、也没有游客 cookie）的访客分配一个游客账号，写入 cookie（本次请求也同步带上） */
export function proxy(request: NextRequest) {
  if (!isDemoMode() || request.cookies.get(DEMO_COOKIE)?.value || request.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.next();
  }

  const email = `guest-${crypto.randomUUID().slice(0, 12)}@${DEMO_EMAIL_DOMAIN}`;
  const headers = new Headers(request.headers);
  headers.set("x-dev-user-email", email);
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set(DEMO_COOKIE, email, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
