import Stripe from "stripe";
import { type PaymentGateway, type WebhookEvent } from "./types";

/**
 * Stripe Checkout（托管收银台）。
 * 支付方式由 Stripe 控制台决定（Settings → Payment methods）：开通「银行卡 + 支付宝 + 微信支付」后，
 * 同一个收银台中美买家都能付，不需要国内商户资质。
 * 回调只认签名正确的 Stripe 事件；买家跳回订单页时也会主动查一次状态（见 syncCheckoutSession），
 * 回调慢一点也不影响买家立刻下载。
 */
let client: Stripe | null = null;
function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY 未配置");
  return (client ??= new Stripe(key));
}

/** Checkout Session -> 统一的支付结果；未完成付款返回 null */
function toEvent(session: Stripe.Checkout.Session, raw: unknown): WebhookEvent | null {
  const orderNo = session.metadata?.orderNo ?? session.client_reference_id;
  if (!orderNo || session.payment_status !== "paid") return null;
  return { orderNo, providerTxnId: session.id, status: "SUCCEEDED", amountCents: session.amount_total ?? -1, raw };
}

export const stripeGateway: PaymentGateway = {
  provider: "STRIPE",
  isConfigured: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createPayment({ orderNo, amountCents, currency, description, returnUrl, customerEmail }) {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      client_reference_id: orderNo,
      metadata: { orderNo },
      payment_intent_data: { metadata: { orderNo }, description },
      customer_email: customerEmail,
      line_items: [
        {
          quantity: 1,
          price_data: { currency: currency.toLowerCase(), unit_amount: amountCents, product_data: { name: description } },
        },
      ],
      locale: "auto",
      success_url: `${returnUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: returnUrl,
      // 30 分钟内未付款自动失效
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
    if (!session.url) throw new Error("Stripe 未返回收银台地址");
    return { providerTxnId: session.id, action: { type: "redirect", url: session.url } };
  },

  async parseWebhook(req) {
    const signature = req.headers.get("stripe-signature");
    if (!signature) throw new Error("缺少 stripe-signature");
    const event = await stripe().webhooks.constructEventAsync(
      await req.text(),
      signature,
      process.env.STRIPE_WEBHOOK_SECRET ?? "",
    );

    switch (event.type) {
      // 银行卡等即时到账：completed 时 payment_status=paid；
      // 延迟到账的支付方式：completed 时还是 unpaid，之后再来 async_payment_succeeded
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        return toEvent(event.data.object, event) ?? { status: "IGNORED" };
      case "checkout.session.async_payment_failed": {
        const s = event.data.object;
        const orderNo = s.metadata?.orderNo ?? s.client_reference_id ?? "";
        return { orderNo, providerTxnId: s.id, status: "FAILED", amountCents: s.amount_total ?? 0, raw: event };
      }
      default:
        return { status: "IGNORED" };
    }
  },
};

/** 买家从收银台跳回时主动查询，已付款则返回支付结果（由调用方履约，履约本身是幂等的） */
export async function syncCheckoutSession(sessionId: string): Promise<WebhookEvent | null> {
  if (!stripeGateway.isConfigured() || !sessionId.startsWith("cs_")) return null;
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  return toEvent(session, { source: "return_url", sessionId: session.id });
}
