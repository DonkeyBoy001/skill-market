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
