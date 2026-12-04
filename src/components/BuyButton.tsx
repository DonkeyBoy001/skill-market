"use client";

import { useState } from "react";

type Provider = "ALIPAY" | "WECHAT_PAY" | "STRIPE";
const PROVIDERS: { id: Provider; label: string }[] = [
  { id: "ALIPAY", label: "支付宝" },
  { id: "WECHAT_PAY", label: "微信支付" },
  { id: "STRIPE", label: "银行卡 / Stripe" },
];

export function BuyButton({ skillId, slug, free }: { skillId: string; slug: string; free: boolean }) {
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
      const data = await res.json();
      if (!res.ok) return setMsg(data.error ?? "出错了");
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
          onClick={async () => (await call(`/api/skills/${slug}/claim`)) && setMsg("已加入你的 Skills")}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          免费获取
        </button>
        {msg && <p className="text-sm text-zinc-500">{msg}</p>}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-zinc-400">选择支付方式</p>
      {PROVIDERS.map((p, i) => (
        <button
          key={p.id}
          disabled={busy}
          onClick={async () => {
            const data = await call("/api/checkout", { skillIds: [skillId], provider: p.id });
            if (!data) return;
            // TODO：qrcode（微信扫码弹窗）与 client_secret（Stripe Elements）
            if (data.action.type === "redirect") window.location.href = data.action.url;
            else setMsg(`暂不支持的支付动作：${data.action.type}`);
          }}
          className={`rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
            i === 0
              ? "bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
              : "border border-zinc-200 hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
          }`}
        >
          {p.label}
        </button>
      ))}
      {msg && <p className="text-sm text-red-500">{msg}</p>}
    </div>
  );
}
