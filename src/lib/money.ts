import type { Currency } from "@prisma/client";
import type { Locale } from "./i18n";

export function formatPrice(cents: number, currency: Currency, locale: Locale = "zh"): string {
  if (cents === 0) return locale === "en" ? "Free" : "免费";
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "zh-CN", { style: "currency", currency }).format(cents / 100);
}

/** 按卖家抽成（基点）拆分金额，平台抽成向下取整，余数归卖家。 */
export function splitAmount(priceCents: number, commissionBps: number) {
  const platformFeeCents = Math.floor((priceCents * commissionBps) / 10_000);
  return { platformFeeCents, sellerAmountCents: priceCents - platformFeeCents };
}

/** 给当前语言显示 / 收款用的价格：英文界面且填了美元价格时用美元，否则用主价格 */
export function skillPrice(
  s: { priceCents: number; currency: Currency; priceUsdCents?: number | null },
  locale: Locale,
): { cents: number; currency: Currency } {
  if (s.priceCents > 0 && locale === "en" && s.currency !== "USD" && s.priceUsdCents && s.priceUsdCents > 0) {
    return { cents: s.priceUsdCents, currency: "USD" };
  }
  return { cents: s.priceCents, currency: s.currency };
}
