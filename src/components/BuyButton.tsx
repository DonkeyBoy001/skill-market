"use client";

import { useState } from "react";
import { apiErrorMessage, dict, type Locale } from "@/lib/i18n";

const primary =
  "rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900";

/**
 * 购买 / 领取按钮。付费统一走 Stripe 收银台：银行卡、支付宝、微信支付都在收银台里选。
 * （直连微信支付 / 支付宝接口需要国内商户资质，接入后再在这里加按钮。）
 */
export function BuyButton({ skillId, slug, free, locale }: { skillId: string; slug: string; free: boolean; locale: Locale }) {
  const t = dict(locale);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(url: string, body?: unknown) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.status === 401) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return null;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg(apiErrorMessage(locale, res.status, data.error)), null;
      return data;
    } finally {
      setBusy(false);
    }
  }

  if (free) {
    return (
      <>
        <button
          disabled={busy}
          onClick={async () => (await call(`/api/skills/${slug}/claim`)) && setMsg(t.claimed)}
          className={primary}
        >
          {t.claimFree}
        </button>
        {msg && <p className="text-sm text-zinc-500">{msg}</p>}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        disabled={busy}
        onClick={async () => {
          const data = await call("/api/checkout", { skillIds: [skillId], provider: "STRIPE" });
          if (!data) return;
          if (data.action.type === "redirect") window.location.href = data.action.url;
          else setMsg(t.genericError);
        }}
        className={primary}
      >
        {busy ? t.redirecting : t.buyNow}
      </button>
      <p className="text-center text-xs text-zinc-400">{t.payMethods}</p>
      {msg && <p className="text-sm text-red-500">{msg}</p>}
    </div>
  );
}
