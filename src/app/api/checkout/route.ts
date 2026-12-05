import { z } from "zod";
import { getCurrentUser, isGuest } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLocale } from "@/lib/i18n-server";
import { createOrder, OrderError } from "@/lib/orders";
import { getGateway, NotImplementedError, PROVIDERS } from "@/lib/payments";
import { siteOrigin } from "@/lib/site";

const Body = z.object({
  skillIds: z.array(z.string()).min(1).max(20),
  provider: z.enum(PROVIDERS as [string, ...string[]]),
});

/** 下单并发起支付，返回前端需要执行的支付动作（跳转 / 二维码 / client secret） */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "参数错误" }, { status: 400 });
  const provider = parsed.data.provider as (typeof PROVIDERS)[number];

  const gateway = getGateway(provider);
  if (!gateway.isConfigured()) return Response.json({ error: "该支付方式暂未开通" }, { status: 503 });

  try {
    const locale = await getLocale();
    const order = await createOrder(user.id, parsed.data.skillIds, locale);
    const site = siteOrigin(req);
    const result = await gateway.createPayment({
      orderNo: order.orderNo,
      amountCents: order.totalCents,
      currency: order.currency,
      description: locale === "en" ? `Skill Market order ${order.orderNo}` : `Skill Market 订单 ${order.orderNo}`,
      returnUrl: `${site}/orders/${order.orderNo}`,
      notifyUrl: `${site}/api/webhooks/${provider === "WECHAT_PAY" ? "wechat" : provider.toLowerCase()}`,
      customerEmail: isGuest(user) ? undefined : user.email,
    });
    await db.payment.create({
      data: {
        orderId: order.id,
        provider,
        amountCents: order.totalCents,
        currency: order.currency,
        providerTxnId: result.providerTxnId,
      },
    });
    return Response.json({ orderNo: order.orderNo, action: result.action });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof NotImplementedError) return Response.json({ error: e.message }, { status: 501 });
    console.error("[checkout]", provider, e);
    return Response.json({ error: "支付渠道暂时不可用，请稍后再试" }, { status: 502 });
  }
}
