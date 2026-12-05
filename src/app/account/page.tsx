import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { db } from "@/lib/db";
import { skillText } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { formatPrice } from "@/lib/money";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getDict();
  return { title: t.myAccount, robots: { index: false } };
}

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");
  const { locale, t } = await getDict();

  const [entitlements, orders] = await Promise.all([
    db.entitlement.findMany({
      where: { userId: user.id },
      include: { skill: { select: { title: true, slug: true, summary: true, titleEn: true, summaryEn: true, titleZh: true, summaryZh: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">{user.name ?? user.email}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {user.email}
            {user.githubLogin && ` · GitHub @${user.githubLogin}`}
          </p>
        </div>
        <LogoutButton className="text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white" label={t.logout} />
      </div>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-semibold">{t.mySkills}</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {t.installHintAccount}{" "}
            <Link href="/guide" className="underline underline-offset-2">{t.guide}</Link>
          </p>
        </div>
        {entitlements.length === 0 ? (
          <p className="text-sm text-zinc-500">
            {t.noSkillsYet} <Link href="/skills" className="underline">{t.browse}</Link>
          </p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {entitlements.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 p-3">
                <div className="min-w-0">
                  <Link href={`/skills/${e.skill.slug}`} className="font-medium underline-offset-2 hover:underline">
                    {skillText(e.skill, locale).title}
                  </Link>
                  <p className="truncate text-sm text-zinc-500">{skillText(e.skill, locale).summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={`/skills/${e.skill.slug}#reviews`}
                  className="text-sm text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:hover:text-white"
                >
                  {t.rateIt}
                </Link>
                <a
                  href={`/api/download/${e.skill.slug}`}
                  className="shrink-0 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
                >
                  {t.download}
                </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t.orders}</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500">{t.noOrders}</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 p-3">
                <Link href={`/orders/${o.orderNo}`} className="font-mono underline-offset-2 hover:underline">
                  {o.orderNo}
                </Link>
                <span className="text-zinc-500">{t.orderStatus[o.status]}</span>
                <span>{formatPrice(o.totalCents, o.currency, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
