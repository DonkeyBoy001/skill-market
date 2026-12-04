import { NotImplementedError, type PaymentGateway } from "./types";

// TODO(支付接入)：npm i stripe；createPayment 用 Checkout Session（mode=payment，metadata.orderNo），
// parseWebhook 用 stripe.webhooks.constructEvent 校验 STRIPE_WEBHOOK_SECRET，处理 checkout.session.completed。
export const stripeGateway: PaymentGateway = {
  provider: "STRIPE",
  isConfigured: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
  async createPayment() {
    throw new NotImplementedError("Stripe 下单");
  },
  async parseWebhook() {
    throw new NotImplementedError("Stripe 回调");
  },
};
