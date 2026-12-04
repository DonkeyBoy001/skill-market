import { redirect } from "next/navigation";
import type { PaymentProvider } from "@prisma/client";
import { db } from "@/lib/db";
import { fulfillPayment } from "@/lib/orders";
import { isMockPayments } from "@/lib/payments";

/** 开发用：模拟支付成功。生产环境或真实渠道已配置时不可用。 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const orderNo = sp.get("orderNo") ?? "";
  const provider = sp.get("provider") as PaymentProvider;
  const txn = sp.get("txn") ?? "";
  if (!isMockPayments(provider)) return Response.json({ error: "mock 支付未启用" }, { status: 403 });

  const order = await db.order.findUnique({ where: { orderNo } });
  if (!order) return Response.json({ error: "订单不存在" }, { status: 404 });

  await fulfillPayment({ orderNo, provider, providerTxnId: txn, amountCents: order.totalCents, raw: { mock: true } });
  redirect(`/orders/${orderNo}`);
}
