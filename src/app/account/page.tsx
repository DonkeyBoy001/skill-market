import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "我的账户" };

const STATUS_LABEL = { PENDING: "待支付", PAID: "已支付", CANCELLED: "已取消", REFUNDED: "已退款" } as const;

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const [entitlements, orders] = await Promise.all([
    db.entitlement.findMany({
      where: { userId: user.id },
      include: { skill: { select: { title: true, slug: true, summary: true } } },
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
        <LogoutButton className="text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white" />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">我的 Skills</h2>
        {entitlements.length === 0 ? (
          <p className="text-sm text-zinc-500">
            还没有 Skill，去 <Link href="/skills" className="underline">逛逛</Link>。
          </p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {entitlements.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 p-3">
                <div className="min-w-0">
                  <Link href={`/skills/${e.skill.slug}`} className="font-medium underline-offset-2 hover:underline">
                    {e.skill.title}
                  </Link>
                  <p className="truncate text-sm text-zinc-500">{e.skill.summary}</p>
                </div>
                <a
                  href={`/api/download/${e.skill.slug}`}
                  className="shrink-0 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
                >
                  下载
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">订单</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500">暂无订单。</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 p-3">
                <Link href={`/orders/${o.orderNo}`} className="font-mono underline-offset-2 hover:underline">
                  {o.orderNo}
                </Link>
                <span className="text-zinc-500">{STATUS_LABEL[o.status]}</span>
                <span>{formatPrice(o.totalCents, o.currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
