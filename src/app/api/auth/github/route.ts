import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { safeNext } from "@/lib/session";

const GITHUB_STATE_COOKIE = "gh_oauth_state"; // 回调里同名

/** 跳转到 GitHub 授权页。state 防 CSRF，同时记住登录后要回到的页面。 */
export async function GET(req: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId || !process.env.GITHUB_CLIENT_SECRET) {
    return Response.json({ error: "GitHub 登录未配置" }, { status: 501 });
  }
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(req.url).origin;
  const next = safeNext(new URL(req.url).searchParams.get("next"));
  const state = randomBytes(16).toString("hex");

  (await cookies()).set(GITHUB_STATE_COOKIE, `${state}:${next}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${site}/api/auth/github/callback`,
    scope: "read:user user:email",
    state,
    allow_signup: "true",
  });
  return Response.redirect(`https://github.com/login/oauth/authorize?${params}`, 302);
}
