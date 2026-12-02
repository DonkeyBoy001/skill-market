import { NotImplementedError, type PaymentGateway } from "./types";

// TODO(支付接入)：微信支付 APIv3。PC 端用 Native 下单（返回 code_url 生成二维码），
// 手机端用 H5 下单；回调需用平台证书验签并用 API v3 key 解密 resource。金额单位本身就是「分」。
export const wechatGateway: PaymentGateway = {
  provider: "WECHAT_PAY",
  isConfigured: () =>
    Boolean(process.env.WECHAT_PAY_MCH_ID && process.env.WECHAT_PAY_APP_ID && process.env.WECHAT_PAY_API_V3_KEY),
  async createPayment() {
    throw new NotImplementedError("微信支付下单");
  },
  async parseWebhook() {
    throw new NotImplementedError("微信支付回调");
  },
};
