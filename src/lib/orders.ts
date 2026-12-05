import { randomBytes } from "node:crypto";
import type { PaymentProvider } from "@prisma/client";
import { db } from "./db";
import type { Locale } from "./i18n";
import { skillPrice, splitAmount } from "./money";

export class OrderError extends Error {}

function newOrderNo() {
  // 例：SM20261202 + 8 位随机，长度满足微信（≤32）/支付宝（≤64）的商户订单号要求
  const d = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `SM${d}${randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * 创建待支付订单。v1 一次只能用一种币种结算。
 * 价格按买家看到的语言取：英文界面且 Skill 填了美元价格时按美元收（见 skillPrice）。
 */
export async function createOrder(userId: string, skillIds: string[], locale: Locale = "zh") {
  const ids = [...new Set(skillIds)];
  if (ids.length === 0) throw new OrderError("购物车为空");

  const skills = await db.skill.findMany({
    where: { id: { in: ids }, status: "PUBLISHED" },
    include: { seller: true },
  });
  if (skills.length !== ids.length) throw new OrderError("部分 Skill 不存在或已下架");
  if (skills.some((s) => s.priceCents === 0)) throw new OrderError("免费 Skill 请直接领取");

  const prices = new Map(skills.map((s) => [s.id, skillPrice(s, locale)]));
  const currencies = new Set([...prices.values()].map((p) => p.currency));
  if (currencies.size > 1) throw new OrderError("暂不支持混合币种结算");

  const owned = await db.entitlement.findMany({ where: { userId, skillId: { in: ids } } });
  if (owned.length) throw new OrderError("已购买过其中的 Skill");

  const items = skills.map((s) => {
    const priceCents = prices.get(s.id)!.cents;
    return { skillId: s.id, sellerId: s.sellerId, priceCents, ...splitAmount(priceCents, s.seller.commissionBps) };
  });

  return db.order.create({
    data: {
      orderNo: newOrderNo(),
      userId,
      currency: prices.get(skills[0].id)!.currency,
      totalCents: items.reduce((sum, i) => sum + i.priceCents, 0),
      items: { create: items },
    },
    include: { items: true },
  });
}

/**
 * 支付成功后履约：更新支付和订单状态，发放 Entitlement。
 * 幂等：渠道重复回调时不会重复发放。
 */
export async function fulfillPayment(evt: {
  orderNo: string;
  provider: PaymentProvider;
  providerTxnId: string;
  amountCents: number;
  raw?: unknown;
}) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { orderNo: evt.orderNo }, include: { items: true } });
    if (!order) throw new OrderError(`订单不存在：${evt.orderNo}`);
    if (order.status === "PAID") return order;
    if (order.status !== "PENDING") throw new OrderError(`订单状态异常：${order.status}`);
    if (evt.amountCents !== order.totalCents) throw new OrderError("支付金额与订单不一致");

    const raw = evt.raw === undefined ? undefined : JSON.parse(JSON.stringify(evt.raw));
    await tx.payment.upsert({
      where: { provider_providerTxnId: { provider: evt.provider, providerTxnId: evt.providerTxnId } },
      create: {
        orderId: order.id,
        provider: evt.provider,
        providerTxnId: evt.providerTxnId,
        amountCents: evt.amountCents,
        currency: order.currency,
        status: "SUCCEEDED",
        rawPayload: raw,
      },
      update: { status: "SUCCEEDED", rawPayload: raw },
    });

    await tx.entitlement.createMany({
      data: order.items.map((i) => ({ userId: order.userId, skillId: i.skillId, orderId: order.id })),
      skipDuplicates: true,
    });

    return tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date() } });
  });
}
