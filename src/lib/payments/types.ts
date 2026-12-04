import type { Currency, PaymentProvider } from "@prisma/client";

export type CreatePaymentInput = {
  orderNo: string;
  amountCents: number;
  currency: Currency;
  description: string;
  /** 支付完成后跳回的页面 */
  returnUrl: string;
  /** 渠道回调地址 */
  notifyUrl: string;
  /** 买家邮箱（Stripe 用来预填收据邮箱） */
  customerEmail?: string;
};

/** 前端拿到后要做的动作：不同渠道交互方式不同 */
export type PaymentAction =
  | { type: "redirect"; url: string } // Stripe Checkout / 支付宝电脑网站支付
  | { type: "qrcode"; codeUrl: string } // 微信 Native 扫码
  | { type: "client_secret"; clientSecret: string }; // Stripe Elements

export type CreatePaymentResult = { providerTxnId?: string; action: PaymentAction };

/** 渠道回调解析后的统一结果。IGNORED：签名有效但与付款结果无关的事件，直接应答成功 */
export type WebhookEvent =
  | {
      orderNo: string;
      providerTxnId: string;
      status: "SUCCEEDED" | "FAILED";
      amountCents: number;
      raw: unknown;
    }
  | { status: "IGNORED" };

export interface PaymentGateway {
  readonly provider: PaymentProvider;
  /** 是否已配置密钥。未配置时开发环境退回 mock 渠道。 */
  isConfigured(): boolean;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** 校验签名并解析回调；签名无效时必须抛错 */
  parseWebhook(req: Request): Promise<WebhookEvent>;
}

export class NotImplementedError extends Error {
  constructor(what: string) {
    super(`${what} 尚未接入`);
  }
}
