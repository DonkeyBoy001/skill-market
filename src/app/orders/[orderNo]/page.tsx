import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { skillText } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { formatPrice } from "@/lib/money";
import { fulfillPayment } from "@/lib/orders";
import { syncCheckoutSession } from "@/lib/payments/stripe";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const { t } = await getDict();
  return { title: t.orderDetail, robots: { index: false } };
}

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNo: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { orderNo } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/orders/${orderNo}`)}`);

  const load = () =>
    db.order.findUnique({
      where: { orderNo },
      include: { items: { include: { skill: { select: { title: true, slug: true, summary: true, titleEn: true } } } } },
    });
  let order = await load();
  if (!order || order.userId !== user.id) notFound();

  // 从 Stripe 收银台跳回：回调可能还没到，主动查一次，付款成功就立刻发放下载权限
  const sessionId = (await searchParams).session_id;
  if (order.status === "PENDING" && sessionId) {
    const evt = await syncCheckoutSession(sessionId).catch((e) => (console.error("[stripe sync]", e), null));
    if (evt?.status === "SUCCEEDED" && evt.orderNo === order.orderNo) {
      await fulfillPayment({ ...evt, provider: "STRIPE" });
      order = (await load())!;
    }
  }

  const { locale, t } = await getDict();
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-xl font-bold">{t.orderTitle(order.orderNo)}</h1>
      <p>{t.status}{t.orderStatus[order.status]}</p>
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between p-3">
            <Link href={`/skills/${i.skill.slug}`} className="underline">
              {skillText(i.skill, locale).title}
            </Link>
            <span>{formatPrice(i.priceCents, order.currency, locale)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right font-semibold">{t.total} {formatPrice(order.totalCents, order.currency, locale)}</p>
      {order.status === "PAID" && (
        <p className="text-sm text-zinc-500">
          {t.paidHint1} <Link href="/account" className="underline">{t.myAccount}</Link> {t.paidHint2}
        </p>
      )}
      {order.status === "PENDING" && sessionId && (
        <p className="text-sm text-zinc-500">{t.confirmingPayment}</p>
      )}
    </div>
  );
}
