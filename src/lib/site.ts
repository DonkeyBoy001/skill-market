/**
 * 站点对外地址。优先用 NEXT_PUBLIC_SITE_URL；没配置时用反向代理转发的 x-forwarded-host / x-forwarded-proto。
 * 不能直接用 req.url：在 Render 上它是容器内部地址（如 https://localhost:10000），跳过去会打不开。
 */
export function siteOrigin(req: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/+$/, "");
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? new URL(req.url).protocol.replace(":", "");
  return host ? `${proto}://${host}` : new URL(req.url).origin;
}

/** 生成 sitemap / 分享卡片时用的公开地址（没有请求对象时用） */
export const PUBLIC_SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://skill-market-us.onrender.com").replace(/\/+$/, "");
