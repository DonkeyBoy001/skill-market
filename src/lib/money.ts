import type { Currency } from "@prisma/client";

export function formatPrice(cents: number, currency: Currency): string {
  if (cents === 0) return "免费";
  return new Intl.NumberFormat("zh-CN", { style: "currency", currency }).format(cents / 100);
}

/** 按卖家抽成（基点）拆分金额，平台抽成向下取整，余数归卖家。 */
export function splitAmount(priceCents: number, commissionBps: number) {
  const platformFeeCents = Math.floor((priceCents * commissionBps) / 10_000);
  return { platformFeeCents, sellerAmountCents: priceCents - platformFeeCents };
}
