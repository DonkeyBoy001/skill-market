/**
 * 演示模式（DEMO_MODE=1）：用于公开预览站。
 * - 每位访客自动分配一个游客账号（cookie），无需登录即可体验下单与下载。
 * - 支付渠道未配置密钥时走 mock 支付。
 * 正式上线收款前必须关闭（删掉 DEMO_MODE 环境变量）。
 */
export const DEMO_COOKIE = "dev_user_email";
export const DEMO_EMAIL_DOMAIN = "guest.demo.local";

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "1";
}

/** 开发环境或演示模式下允许 mock 登录 / mock 支付 */
export function allowMocks(): boolean {
  return process.env.NODE_ENV !== "production" || isDemoMode();
}
