import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { isGithubLoginEnabled } from "@/lib/auth";
import { getDict } from "@/lib/i18n-server";
import { getSessionUser, safeNext } from "@/lib/session";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getDict();
  return { title: t.login, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getSessionUser()) redirect(next);
  const { locale, t } = await getDict();

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-6">
      <div>
        <h1 className="text-xl font-bold">{t.loginTitle}</h1>
        <p className="mt-1 text-sm text-zinc-500">{t.loginSubtitle}</p>
      </div>
      <LoginForm next={next} githubEnabled={isGithubLoginEnabled()} error={sp.error?.slice(0, 100)} locale={locale} />
    </div>
  );
}
