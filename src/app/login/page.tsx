import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isGithubLoginEnabled } from "@/lib/auth";
import { getSessionUser, safeNext } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "登录" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSessionUser()) redirect(next);

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-6">
      <div>
        <h1 className="text-xl font-bold">登录 Skill Market</h1>
        <p className="mt-1 text-sm text-zinc-500">登录后可购买、领取和下载 Skills。</p>
      </div>
      <LoginForm next={next} githubEnabled={isGithubLoginEnabled()} error={sp.error?.slice(0, 100)} />
    </div>
  );
}
