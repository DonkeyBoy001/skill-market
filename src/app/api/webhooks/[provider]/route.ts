import { db } from "@/lib/db";
import { fulfillPayment } from "@/lib/orders";
import { getRealGateway, NotImplementedError, PROVIDER_SLUGS } from "@/lib/payments";

/** 支付渠道异步通知：/api/webhooks/stripe | wechat | alipay */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const provider = PROVIDER_SLUGS[(await params).provider];
  if (!provider) return Response.json({ error: "未知渠道" }, { status: 404 });

  try {
    const evt = await getRealGateway(provider).parseWebhook(req);
    if (evt.status === "SUCCEEDED") await fulfillPayment({ ...evt, provider });
    if (evt.status === "FAILED") {
      await db.payment.updateMany({
        where: { provider, providerTxnId: evt.providerTxnId, status: "CREATED" },
        data: { status: "FAILED", rawPayload: JSON.parse(JSON.stringify(evt.raw)) },
      });
    }
    // 各渠道要求的应答格式不同（微信要 JSON code，支付宝要纯文本 success），接入时在网关里处理
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof NotImplementedError) return Response.json({ error: e.message }, { status: 501 });
    console.error("[webhook]", provider, e);
    return Response.json({ error: "回调处理失败" }, { status: 400 });
  }
}
