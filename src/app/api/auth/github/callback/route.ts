import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { createSession, safeNext } from "@/lib/session";
import { siteOrigin } from "@/lib/site";

const STATE_COOKIE = "gh_oauth_state";

type GithubUser = { id: number; login: string; name: string | null; avatar_url: string };
type GithubEmail = { email: string; primary: boolean; verified: boolean };

/** GitHub 授权回调：换 token → 取用户和已验证邮箱 → 找到或创建本站用户 → 登录 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const site = siteOrigin(req);
  const fail = (msg: string) => Response.redirect(`${site}/login?error=${encodeURIComponent(msg)}`, 302);

  const store = await cookies();
  const [savedState, savedNext] = (store.get(STATE_COOKIE)?.value ?? "").split(/:(.*)/s);
  store.delete(STATE_COOKIE);
  const code = url.searchParams.get("code");
  if (!code || !savedState || url.searchParams.get("state") !== savedState) return fail("GitHub 登录已失效，请重试");

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${site}/api/auth/github/callback`,
    }),
  });
  const token = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
  if (!token.access_token) return fail("GitHub 授权失败，请重试");

  const gh = (path: string) =>
    fetch(`https://api.github.com${path}`, {
      headers: { authorization: `Bearer ${token.access_token}`, accept: "application/vnd.github+json", "user-agent": "skill-market" },
    }).then((r) => (r.ok ? r.json() : null));
  const [ghUser, emails] = (await Promise.all([gh("/user"), gh("/user/emails")])) as [GithubUser | null, GithubEmail[] | null];
  if (!ghUser) return fail("读取 GitHub 账号失败");
  const email = (emails ?? []).find((e) => e.primary && e.verified)?.email?.toLowerCase();

  const githubId = String(ghUser.id);
  let user = await db.user.findUnique({ where: { githubId } });
  if (!user) {
    if (!email) return fail("你的 GitHub 账号没有已验证的邮箱，请先在 GitHub 验证邮箱，或用邮箱注册");
    const byEmail = await db.user.findUnique({ where: { email } });
    if (byEmail) {
      // 关联到同邮箱的已有账号。本站注册时不验证邮箱，为防止别人抢先用这个邮箱注册后
      // 再借 GitHub 关联「接管」账号，关联时清除原密码并注销其他会话，以 GitHub 验证过的身份为准。
      user = await db.user.update({
        where: { id: byEmail.id },
        data: { githubId, githubLogin: ghUser.login, passwordHash: null, avatarUrl: byEmail.avatarUrl ?? ghUser.avatar_url },
      });
      await db.session.deleteMany({ where: { userId: user.id } });
    } else {
      user = await db.user.create({
        data: { email, githubId, githubLogin: ghUser.login, name: ghUser.name ?? ghUser.login, avatarUrl: ghUser.avatar_url },
      });
    }
  } else if (user.githubLogin !== ghUser.login) {
    user = await db.user.update({ where: { id: user.id }, data: { githubLogin: ghUser.login } });
  }

  await createSession(user.id);
  return Response.redirect(`${site}${safeNext(savedNext)}`, 302);
}
