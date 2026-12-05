import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, DEMO_EMAIL_DOMAIN, isDemoMode } from "@/lib/demo";
import { isLocale, LOCALE_COOKIE, LOCALE_HEADER } from "@/lib/i18n";

const SESSION_COOKIE = "sm_session"; // 与 src/lib/session.ts 保持一致（proxy 里不引入数据库代码）
const YEAR = 60 * 60 * 24 * 365;

/**
 * 1. 网址带 ?lang=en / ?lang=zh 时记住语言（写 cookie，本次请求也同步生效），方便直接分享英文 / 中文链接。
 * 2. 演示模式下给没有身份（未登录、也没有游客 cookie）的访客分配一个游客账号，写入 cookie（本次请求也同步带上）。
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const cookiesToSet: [string, string, number][] = [];

  const lang = request.nextUrl.searchParams.get("lang");
  if (isLocale(lang)) {
    headers.set(LOCALE_HEADER, lang);
    cookiesToSet.push([LOCALE_COOKIE, lang, YEAR]);
  }

  const isPage = !request.nextUrl.pathname.startsWith("/api/");
  if (isPage && isDemoMode() && !request.cookies.get(DEMO_COOKIE)?.value && !request.cookies.get(SESSION_COOKIE)?.value) {
    const email = `guest-${crypto.randomUUID().slice(0, 12)}@${DEMO_EMAIL_DOMAIN}`;
    headers.set("x-dev-user-email", email);
    cookiesToSet.push([DEMO_COOKIE, email, 60 * 60 * 24 * 30]);
  }

  if (cookiesToSet.length === 0) return NextResponse.next();
  const res = NextResponse.next({ request: { headers } });
  for (const [name, value, maxAge] of cookiesToSet) {
    res.cookies.set(name, value, { httpOnly: name !== LOCALE_COOKIE, sameSite: "lax", maxAge, path: "/" });
  }
  return res;
}

export const config = {
  // 静态资源、图标、robots / sitemap 不需要经过这里
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"],
};
