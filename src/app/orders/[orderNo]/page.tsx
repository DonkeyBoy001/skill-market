import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "订单详情" };

const STATUS_LABEL = { PENDING: "待支付", PAID: "已支付", CANCELLED: "已取消", REFUNDED: "已退款" } as const;

export default async function OrderPage({ params }: { params: Promise<{ orderNo: string }> }) {
  const user = await getCurrentUser();
  const order = await db.order.findUnique({
    where: { orderNo: (await params).orderNo },
    include: { items: { include: { skill: { select: { title: true, slug: true } } } } },
  });
  if (!order || !user || order.userId !== user.id) notFound();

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
    </div>
  );
}
