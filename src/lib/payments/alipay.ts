import { NotImplementedError, type PaymentGateway } from "./types";

// TODO(支付接入)：npm i alipay-sdk；PC 用 alipay.trade.page.pay（返回跳转 URL），
// 手机用 alipay.trade.wap.pay；异步通知用支付宝公钥验签，trade_status=TRADE_SUCCESS 视为成功。注意金额单位是「元」。
export const alipayGateway: PaymentGateway = {
  provider: "ALIPAY",
  isConfigured: () => Boolean(process.env.ALIPAY_APP_ID && process.env.ALIPAY_PRIVATE_KEY),
  async createPayment() {
    throw new NotImplementedError("支付宝下单");
  },
  async parseWebhook() {
    throw new NotImplementedError("支付宝回调");
  },
};
