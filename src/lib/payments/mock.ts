import type { PaymentProvider } from "@prisma/client";
import type { PaymentGateway } from "./types";

/**
 * 开发用 mock 渠道：跳转到 /api/payments/mock/complete，直接把订单标记为已支付。
 * 只在非生产环境、且真实渠道未配置时使用。
 */
export function mockGateway(provider: PaymentProvider): PaymentGateway {
  return {
    provider,
    isConfigured: () => true,
    async createPayment({ orderNo }) {
      const providerTxnId = `mock_${provider.toLowerCase()}_${orderNo}`;
      const params = new URLSearchParams({ orderNo, provider, txn: providerTxnId });
      return { providerTxnId, action: { type: "redirect", url: `/api/payments/mock/complete?${params}` } };
    },
    async parseWebhook() {
      throw new Error("mock 渠道没有回调");
    },
  };
}
