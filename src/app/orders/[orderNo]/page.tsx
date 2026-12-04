import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";
import { fulfillPayment } from "@/lib/orders";
import { syncCheckoutSession } from "@/lib/payments/stripe";

export const dynamic = "force-dynamic";
export const metadata = { title: "订单详情" };

const STATUS_LABEL = { PENDING: "待支付", PAID: "已支付", CANCELLED: "已取消", REFUNDED: "已退款" } as const;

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
      include: { items: { include: { skill: { select: { title: true, slug: true } } } } },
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

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-xl font-bold">订单 {order.orderNo}</h1>
      <p>状态：{STATUS_LABEL[order.status]}</p>
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {order.items.map((i) => (
          <li key={i.id} className="flex justify-between p-3">
            <Link href={`/skills/${i.skill.slug}`} className="underline">
              {i.skill.title}
            </Link>
            <span>{formatPrice(i.priceCents, order.currency)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right font-semibold">合计 {formatPrice(order.totalCents, order.currency)}</p>
      {order.status === "PAID" && (
        <p className="text-sm text-zinc-500">
          已发放下载权限，可在 <Link href="/account" className="underline">我的账户</Link> 或 Skill 详情页下载。
        </p>
      )}
      {order.status === "PENDING" && sessionId && (
        <p className="text-sm text-zinc-500">正在确认付款结果，请稍后刷新本页。</p>
      )}
    </div>
  );
}
