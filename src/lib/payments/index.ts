import type { PaymentProvider } from "@prisma/client";
import { alipayGateway } from "./alipay";
import { allowMocks } from "../demo";
import { mockGateway } from "./mock";
import { stripeGateway } from "./stripe";
import type { PaymentGateway } from "./types";
import { wechatGateway } from "./wechat";

export * from "./types";

const gateways: Record<PaymentProvider, PaymentGateway> = {
  STRIPE: stripeGateway,
  WECHAT_PAY: wechatGateway,
  ALIPAY: alipayGateway,
};

export const PROVIDERS = Object.keys(gateways) as PaymentProvider[];

export function isMockPayments(provider: PaymentProvider): boolean {
  return allowMocks() && !gateways[provider].isConfigured();
}

export function getGateway(provider: PaymentProvider): PaymentGateway {
  return isMockPayments(provider) ? mockGateway(provider) : gateways[provider];
}

/** 真实渠道（回调永远走真实渠道验签，不走 mock） */
export function getRealGateway(provider: PaymentProvider): PaymentGateway {
  return gateways[provider];
}

/** URL 片段 -> 渠道，用于 /api/webhooks/[provider] */
export const PROVIDER_SLUGS: Record<string, PaymentProvider> = {
  stripe: "STRIPE",
  wechat: "WECHAT_PAY",
  alipay: "ALIPAY",
};
